<?php

namespace App\Http\Controllers\Api;

use App\Auth\Username;
use App\Chat\ChatGroups;
use App\Data\Crests;
use App\Http\Controllers\Controller;
use App\League\Alliance;
use App\League\CoachSlots;
use App\League\Contract;
use App\League\CupBracket;
use App\League\Integrity;
use App\League\Joining;
use App\League\LeagueFactory;
use App\League\LeagueStarter;
use App\League\LeagueTiers;
use App\League\Leaving;
use App\League\LiveDraw;
use App\League\Presence;
use App\League\SeasonScheduler;
use App\League\SeasonStats;
use App\Models\Club;
use App\Models\League;
use App\Models\LeagueJoinRequest;
use App\Models\LeagueMembership;
use App\Models\User;
use App\Rules\NotJunk;
use App\Season\Objectives;
use App\Support\GameClock;
use App\Support\Nation;
use App\Tournament\Entries;
use App\Wallet\Wallet;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Private leagues and the way in [PLAN 2.1, 2.3]: make a league, ask to join by its code, the owner
 * approves, and the coach takes a club no one has. Every rule lives in App\League.
 */
class LeagueController extends Controller
{
    /** My leagues: the ones I run, coach in, or asked to join. */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $ids = League::where('owner_id', $user->id)->pluck('id')
            ->merge(LeagueMembership::where('user_id', $user->id)->whereNull('left_at')->pluck('league_id'))
            ->merge(LeagueJoinRequest::where('user_id', $user->id)->where('status', '!=', 'rejected')->pluck('league_id'))
            ->unique();
        $leagues = League::whereIn('id', $ids)->with('season', 'owner')->orderByDesc('id')->get();

        return response()->json([
            'leagues' => $leagues->map(fn (League $l) => $this->leagueData($l, $user)),
            'active_teams' => Joining::activeTeams($user),
            // [Sprint 24 B3] The slots open for the account's age now, of all of them, and when the next one opens.
            'max_active_teams' => CoachSlots::open($user),
            'slots_total' => (int) config('game.league.max_active_teams'),
            'next_slot_at' => CoachSlots::next($user)?->toIso8601ZuluString(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->settings($request, true);
        self::slotsFit($data['round_times'] ?? [], $data['second_slot_minutes'] ?? null);
        $alliance = $data['alliance'] ?? null;
        unset($data['alliance']);
        $league = DB::transaction(function () use ($request, $data, $alliance) {
            $league = LeagueFactory::create($request->user(), $data);
            // [Sprint 40 D1] Its alliance tournament, planned now and formed before its first round.
            if ($alliance) {
                Alliance::plan($league->load('season'), $request->user(), $alliance);
            }

            return $league;
        });
        // [Sprint 40 B3] The league's group from its first minute, while the coaches gather.
        ChatGroups::forLeague($league);

        return response()->json(['league' => $this->leagueData($league->load('season', 'owner'), $request->user())], 201);
    }

    public function show(Request $request, League $league): JsonResponse
    {
        $this->visible($request->user(), $league);

        return response()->json(['league' => $this->leagueData($league->load('season', 'owner'), $request->user())]);
    }

    /** The owner changes settings until the league starts; then all of them are locked [PLAN 2.3]. */
    public function update(Request $request, League $league): JsonResponse
    {
        $this->owner($request->user(), $league);
        abort_if($league->isLocked(), 409, 'إعدادات الدوري مقفلة منذ بدايته.');
        $data = $this->settings($request, false);
        self::slotsFit($data['round_times'] ?? $league->round_times ?? [], array_key_exists('second_slot_minutes', $data) ? $data['second_slot_minutes'] : $league->second_slot_minutes);
        if (array_key_exists('name', $data)) {
            $name = trim((string) $data['name']);
            $data['name'] = $name !== '' ? $name : $league->template.' #'.$league->code;
        }
        DB::transaction(function () use ($request, $league, $data) {
            if ($coins = $this->chargeCustomization($request, $league, $data)) {
                $data['custom_coins'] = $coins;
            }
            // Conditional on still waiting: a start in the same moment wins and the change is refused.
            $changed = DB::table('leagues')->where('id', $league->id)->whereNull('settings_locked_at')
                ->update(collect($data)->map(fn ($v) => is_array($v) ? json_encode(array_values($v)) : $v)->all() + ['updated_at' => GameClock::now()]);
            abort_if($changed !== 1, 409, 'إعدادات الدوري مقفلة منذ بدايته.');
            if (isset($data['starts_at'])) {
                DB::table('seasons')->where('league_id', $league->id)->where('number', 1)->update(['starts_at' => $data['starts_at']]);
            }
            // New times make the calendar again (nothing has been played before the start).
            if (array_intersect_key($data, array_flip(['starts_at', 'prep_days', 'rounds_per_day', 'round_times', 'second_slot_minutes', 'rest_days']))) {
                $fresh = $league->fresh();
                SeasonScheduler::build($fresh, $fresh->season);
            }
        });

        return response()->json(['league' => $this->leagueData($league->fresh()->load('season', 'owner'), $request->user())]);
    }

    /**
     * The live draw [X26]: its time and the hash announced before it; once drawn, the seed, the clubs in their
     * slots, the first league round and the cup's first ties. The screen reveals one slot every reveal_ms
     * from drawn_at, so every member sees the same slot at the same moment.
     */
    public function draw(Request $request, League $league): JsonResponse
    {
        $this->visible($request->user(), $league);
        $league->load('owner', 'season');
        $cards = $league->drawn_at ? $this->clubCards($league) : [];
        $first = fn (string $competition) => DB::table('fixtures')->where('season_id', $league->season->id)->where('competition', $competition)
            ->where('round', 1)->where('is_bye', false)->whereNotNull('home_id')->whereNotNull('away_id')->orderBy('id')->get()
            ->map(fn ($f) => ['home' => $cards[$f->home_id] ?? null, 'away' => $cards[$f->away_id] ?? null])->values();

        return response()->json([
            'draw_at' => $league->draw_at?->toIso8601ZuluString(),
            'commit' => $league->draw_commit,
            'drawn_at' => $league->drawn_at?->toIso8601ZuluString(),
            'seed' => $league->drawn_at ? (int) $league->draw_seed : null,
            'reveal_ms' => (int) config('game.draw.reveal_ms'),
            'server_now' => GameClock::nowMs(),
            'committee' => ['owner' => $league->owner?->name],
            'is_owner' => $league->isOwner($request->user()),
            'can_schedule' => $league->isOwner($request->user()) && ! $league->settings_locked_at && ! $league->drawn_at,
            'starts_at' => $league->starts_at->toIso8601ZuluString(),
            'slots' => $league->drawn_at ? collect(json_decode($league->draw_order, true))->filter(fn ($id) => isset($cards[$id]))
                ->values()->map(fn ($id, $i) => ['slot' => $i + 1, 'club' => $cards[$id]]) : [],
            'league_round' => $league->drawn_at ? $first('league') : [],
            'cup_round' => $league->drawn_at ? $first('cup') : [],
            // [Sprint 40 C1] A league whose maker chose the draw: its players, then the balls that gave each his team.
            'entry_mode' => Entries::mode($league),
            'entrants' => Entries::mode($league) === 'draw' ? Entries::list($league) : [],
            'owners' => array_map(fn ($s) => ['club' => $cards[$s['club']] ?? null, 'user' => $s['user']], Entries::steps($league)),
        ]);
    }

    public function scheduleDraw(Request $request, League $league): JsonResponse
    {
        $this->owner($request->user(), $league);
        $data = $request->validate(['draw_at' => ['required', 'date']]);
        LiveDraw::schedule($league, $data['draw_at']);

        return $this->draw($request, $league->fresh());
    }

    /**
     * A round's second slot [X31] ends before the next round of the day locks: its gap and a match's length (half an
     * hour, room to spare) fit between two round times.
     */
    private static function slotsFit(array $times, ?int $gap): void
    {
        if (! $gap || count($times) < 2) {
            return;
        }
        $minutes = array_map(fn ($t) => (int) substr($t, 0, 2) * 60 + (int) substr($t, 3, 2), $times);
        sort($minutes);
        $tightest = min(array_map(fn ($a, $b) => $b - $a, array_slice($minutes, 0, -1), array_slice($minutes, 1)));
        if ($gap + 30 > $tightest) {
            throw ValidationException::withMessages(['second_slot_minutes' => 'الفترة الثانية تتداخل مع الجولة التالية في نفس اليوم: قلّل المدة إلى '.max(0, $tightest - 30).' دقيقة أو أقل.']);
        }
    }

    /**
     * [audit 1.2] The developers' tools (a development league, "start now"): never in production, and anywhere else
     * than a developer's machine or the tests (a demo server) for the admins only.
     */
    public static function devTools(Request $request): bool
    {
        return ! app()->isProduction() && (app()->environment('local', 'testing') || (bool) $request->user()?->isAdmin());
    }

    /** "Start now" for the owner, in development only [PLAN 2.1]. */
    public function start(Request $request, League $league): JsonResponse
    {
        abort_unless(self::devTools($request), 404);
        $this->owner($request->user(), $league);
        abort_unless(LeagueStarter::start($league), 409, 'بدأ الدوري من قبل.');

        return response()->json(['league' => $this->leagueData($league->fresh()->load('season', 'owner'), $request->user())]);
    }

    /** Ask to join with the league's 8-letter code. */
    public function join(Request $request): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'string', 'max:20']]);
        $code = strtoupper(preg_replace('/[\s#-]+/', '', $data['code']));
        $league = League::where('code', $code)->first();
        abort_unless($league, 404, 'لا يوجد دوري بهذا الكود.');
        $joinRequest = Joining::request($request->user(), $league->load('season'));

        return response()->json([
            'request' => $this->requestData($joinRequest),
            'league' => $this->leagueData($league->load('owner'), $request->user()),
        ], $joinRequest->wasRecentlyCreated ? 201 : 200);
    }

    /**
     * Ask for a holiday of 1 to 7 days in this league alone, once a season, with a reason its owner approves [X4].
     * The account's holiday covers every league without asking (PUT /auth/vacation).
     */
    public function vacation(Request $request, League $league): JsonResponse
    {
        $data = $request->validate([
            'days' => ['required', 'integer', 'between:1,'.config('game.league.vacation_max_days')],
            'reason' => ['required', 'string', 'min:5', 'max:300'],
        ]);
        Presence::askHoliday($this->membership($request->user(), $league), (int) $data['days'], trim($data['reason']), $league->isOwner($request->user()));

        return response()->json(['league' => $this->leagueData($league->fresh()->load('season', 'owner'), $request->user())]);
    }

    /** The owner approves a coach's holiday request [X4]. */
    public function approveVacation(Request $request, League $league, LeagueMembership $membership): JsonResponse
    {
        return $this->decideVacation($request, $league, $membership, true);
    }

    public function rejectVacation(Request $request, League $league, LeagueMembership $membership): JsonResponse
    {
        return $this->decideVacation($request, $league, $membership, false);
    }

    private function decideVacation(Request $request, League $league, LeagueMembership $membership, bool $approve): JsonResponse
    {
        $this->owner($request->user(), $league);
        abort_unless($membership->league_id === $league->id, 404);
        Presence::decide($membership, $approve);

        return response()->json(['league' => $this->leagueData($league->fresh()->load('season', 'owner'), $request->user())]);
    }

    public function endVacation(Request $request, League $league): JsonResponse
    {
        Presence::endHoliday($this->membership($request->user(), $league));

        return response()->json(['league' => $this->leagueData($league->fresh()->load('season', 'owner'), $request->user())]);
    }

    /** The coach resigns: the club goes back to a bot [PLAN 2.2, Sprint 32]. */
    public function resign(Request $request, League $league): JsonResponse
    {
        Leaving::resign($this->membership($request->user(), $league));

        return response()->json(['left' => true]);
    }

    /** The owner sends a coach away with a written reason that every member sees [PLAN 2.1]. */
    public function kick(Request $request, League $league, LeagueMembership $membership): JsonResponse
    {
        $this->owner($request->user(), $league);
        abort_unless($membership->league_id === $league->id, 404);
        $data = $request->validate(['reason' => ['required', 'string', 'min:3', 'max:200']]);
        Leaving::kick($membership, trim($data['reason']));

        return response()->json(['league' => $this->leagueData($league->fresh()->load('season', 'owner'), $request->user())]);
    }

    /** Take back my request while it waits. */
    public function cancel(Request $request, League $league): JsonResponse
    {
        $gone = LeagueJoinRequest::where('league_id', $league->id)->where('user_id', $request->user()->id)->where('status', 'pending')->delete();
        abort_unless($gone === 1, 404, 'لا يوجد طلب معلق لك في هذا الدوري.');

        return response()->json(['cancelled' => true]);
    }

    public function requests(Request $request, League $league): JsonResponse
    {
        $this->owner($request->user(), $league);
        $requests = $league->requests()->with('user')->orderByRaw("case status when 'pending' then 0 else 1 end")->orderBy('id')->get();

        return response()->json(['requests' => $requests->map(fn ($r) => $this->requestData($r))]);
    }

    public function approve(Request $request, League $league, LeagueJoinRequest $joinRequest): JsonResponse
    {
        return $this->decide($request, $league, $joinRequest, true);
    }

    public function reject(Request $request, League $league, LeagueJoinRequest $joinRequest): JsonResponse
    {
        return $this->decide($request, $league, $joinRequest, false);
    }

    /** Every club with what a coach needs to choose: coach or bot, strength, money, squad value [PLAN 2.1]. */
    public function clubs(Request $request, League $league): JsonResponse
    {
        $this->approvedOnly($request->user(), $league);
        $clubs = $league->clubs()->with('user')->withSum('players as squad_value', 'value')->withCount('players')
            ->orderByDesc('strength_snapshot')->orderBy('id')->get();

        // Every club's objectives in one query, not three per club.
        $objectives = $this->objectivesOf($league->id);

        return response()->json(['clubs' => $clubs->map(fn (Club $c) => $this->clubData($c, $objectives))]);
    }

    public function club(Request $request, League $league, Club $club): JsonResponse
    {
        $this->approvedOnly($request->user(), $league);
        abort_unless($club->league_id === $league->id, 404);
        $club->load('user')->loadSum('players as squad_value', 'value')->loadCount('players');
        $players = $club->players()->with('master')->get()
            ->sortBy(fn ($p) => [['gk' => 0, 'def' => 1, 'mid' => 2, 'att' => 3][$p->master->line] ?? 4, -$p->overall])->values();

        return response()->json($this->clubData($club) + [
            'players' => $players->map(fn ($p) => [
                'id' => $p->id, 'name' => $p->master->name, 'position' => $p->master->position, 'line' => $p->master->line,
                'age' => $p->master->age, 'nationality' => Nation::name($p->master->nationality),
                'overall' => $p->overall, 'potential' => $p->master->potential, 'value' => (int) $p->value,
                'fitness' => $p->fitness, 'injured_matches' => $p->injured_matches, 'suspended_matches' => $p->suspended_matches,
            ]),
        ]);
    }

    /** The season's calendar: every league round and cup day with its time (UTC; screens show the device's time) [PLAN 2.4]. */
    public function fixtures(Request $request, League $league): JsonResponse
    {
        $this->approvedOnly($request->user(), $league);
        $this->ensureCalendar($league);
        $season = $league->season;
        $clubs = $this->clubCards($league);
        $stages = CupBracket::stages($league->team_count);
        $rows = DB::table('fixtures')->where('season_id', $season->id)->orderBy('scheduled_at')->orderBy('competition')->orderBy('id')->get();
        // [Sprint 21 E4.3] A played or live match opens its report or the match itself.
        $matches = DB::table('matches')->whereIn('fixture_id', $rows->pluck('id'))->pluck('id', 'fixture_id');

        return response()->json([
            'season' => $this->seasonData($league),
            'fixtures' => $rows->map(fn ($f) => [
                'id' => $f->id, 'competition' => $f->competition, 'round' => $f->round,
                'stage' => $f->competition === 'cup' ? $stages[$f->round - 1] : null,
                'scheduled_at' => Carbon::parse($f->scheduled_at, 'UTC')->toIso8601ZuluString(),
                'home' => $f->home_id ? $clubs[$f->home_id] : null, 'away' => $f->away_id ? $clubs[$f->away_id] : null,
                'is_bye' => (bool) $f->is_bye, 'status' => $f->status, 'home_goals' => $f->home_goals, 'away_goals' => $f->away_goals,
                // A round in two slots [X31].
                'slot' => (int) $f->slot, 'match_of_day' => (bool) $f->match_of_day, 'match_id' => $matches[$f->id] ?? null,
            ])->values(),
        ]);
    }

    /** The league table, with "played" and who rests in the next round when the count is odd [PLAN 2.4]. */
    public function standings(Request $request, League $league): JsonResponse
    {
        $this->approvedOnly($request->user(), $league);
        $this->ensureCalendar($league);
        $season = $league->season;
        $clubs = $this->clubCards($league);
        $rows = collect($clubs)->map(fn ($c) => $c + ['played' => 0, 'won' => 0, 'drawn' => 0, 'lost' => 0, 'goals_for' => 0, 'goals_against' => 0]);
        $done = DB::table('fixtures')->where('season_id', $season->id)->where('competition', 'league')->where('is_bye', false)->where('status', 'finished')->get();
        foreach ($done as $f) {
            foreach ([[$f->home_id, $f->home_goals, $f->away_goals], [$f->away_id, $f->away_goals, $f->home_goals]] as [$id, $for, $against]) {
                $r = $rows[$id];
                $r['played']++;
                $r['goals_for'] += $for;
                $r['goals_against'] += $against;
                $r[$for > $against ? 'won' : ($for === $against ? 'drawn' : 'lost')]++;
                $rows[$id] = $r;
            }
        }
        $next = DB::table('fixtures')->where('season_id', $season->id)->where('competition', 'league')->where('status', 'scheduled')->min('round');
        $resting = $next ? DB::table('fixtures')->where('season_id', $season->id)->where('round', $next)->where('competition', 'league')->where('is_bye', true)->value('home_id') : null;
        // Points the FA took off [X28].
        $off = Integrity::deductions($season->id);
        $table = $rows->map(fn ($r) => $r + ['goal_difference' => $r['goals_for'] - $r['goals_against'], 'points' => 3 * $r['won'] + $r['drawn'] - ($off[$r['id']] ?? 0),
            'deducted' => $off[$r['id']] ?? 0, 'rests_next' => $r['id'] === $resting])
            ->sortBy([['points', 'desc'], ['goal_difference', 'desc'], ['goals_for', 'desc'], ['strength_cp', 'desc']])->values()
            ->map(fn ($r, $i) => ['position' => $i + 1] + $r);

        return response()->json(['season' => $this->seasonData($league), 'next_round' => $next, 'table' => $table]);
    }

    /** The statistics centre [X17]: the season's table in detail, scorers, assists, cards, money, value and runs. */
    public function stats(Request $request, League $league): JsonResponse
    {
        $this->approvedOnly($request->user(), $league);
        $this->ensureCalendar($league);

        return response()->json(['season' => $this->seasonData($league)] + SeasonStats::of($league->id, $league->season->id));
    }

    /** The cup's bracket, stage by stage with each stage's day [PLAN 2.5]. */
    public function cup(Request $request, League $league): JsonResponse
    {
        $this->approvedOnly($request->user(), $league);
        $this->ensureCalendar($league);
        $season = $league->season;
        $clubs = $this->clubCards($league);
        $ties = DB::table('cup_ties')->join('fixtures', 'fixtures.id', '=', 'cup_ties.fixture_id')->where('cup_ties.season_id', $season->id)
            ->select('cup_ties.*', 'fixtures.scheduled_at', 'fixtures.status', 'fixtures.home_goals', 'fixtures.away_goals')->orderBy('cup_ties.slot')->get()->groupBy('stage');
        $ids = DB::table('cup_ties')->where('season_id', $season->id)->pluck('slot', 'id');

        return response()->json(['stages' => collect(CupBracket::stages($league->team_count))->map(fn ($stage) => [
            'stage' => $stage,
            'scheduled_at' => Carbon::parse($ties[$stage][0]->scheduled_at, 'UTC')->toIso8601ZuluString(),
            'ties' => $ties[$stage]->map(fn ($t) => [
                'id' => $t->id, 'slot' => $t->slot,
                'home' => $t->home_id ? $clubs[$t->home_id] : null, 'away' => $t->away_id ? $clubs[$t->away_id] : null,
                'winner_id' => $t->winner_id, 'status' => $t->status, 'home_goals' => $t->home_goals, 'away_goals' => $t->away_goals,
                'next' => $t->next_tie_id ? ['slot' => $ids[$t->next_tie_id], 'side' => $t->next_side] : null,
            ])->values(),
        ])]);
    }

    /** Take a club no coach has. 409 "taken" sends the coach back to the list. */
    public function claim(Request $request, League $league, Club $club): JsonResponse
    {
        abort_unless($club->league_id === $league->id, 404);
        $membership = Joining::claim($request->user(), $league, $club->id);
        $club->refresh()->load('user')->loadSum('players as squad_value', 'value')->loadCount('players');

        return response()->json(['club' => $this->clubData($club), 'joined_at' => $membership->joined_at->toIso8601ZuluString()], 201);
    }

    private function decide(Request $request, League $league, LeagueJoinRequest $joinRequest, bool $approve): JsonResponse
    {
        $this->owner($request->user(), $league);
        abort_unless($joinRequest->league_id === $league->id, 404);

        return response()->json(['request' => $this->requestData(Joining::decide($joinRequest, $approve)->load('user'))]);
    }

    /** The settings of a new league, or the ones changed before it starts (team count, template and budget are fixed). */
    private function settings(Request $request, bool $creating): array
    {
        $c = config('game.league');
        $e = config('game.economy');
        // A development league (never in production) is the developers' tool for a season in minutes: free, and with
        // the old freedom (a few clubs, one day to get ready, two rounds a day) so the clock can be raced.
        $dev = self::devTools($request) && ($creating ? $request->boolean('is_dev') : (bool) $request->route('league')?->is_dev);
        $prep = $dev ? ['between:0,'.max($c['prep_days_options'])] : [Rule::in($c['prep_days_options'])];
        // [UP9] Every setting may be left out: the free league's own value takes its place (LeagueTiers).
        $rules = [
            'name' => ['nullable', 'string', 'max:60', new NotJunk],
            'rounds_per_day' => ['sometimes', 'integer', 'between:'.$c['rounds_per_day'][0].','.($dev ? 2 : $c['rounds_per_day'][1])],
            'round_times' => ['sometimes', 'array', 'size:'.(int) $request->input('rounds_per_day', 1)],
            'round_times.*' => ['date_format:H:i', 'distinct'],
            'prep_days' => ['sometimes', 'integer', ...$prep],
            'season_end_mode' => ['sometimes', Rule::in(League::END_MODES)],
            'starts_at' => [$creating ? 'required' : 'sometimes', 'date'],
            'fair_league' => ['sometimes', 'boolean'],
            // The integrity system: bribes, spies and the FA [X28], the owner's choice before the start.
            'integrity' => ['sometimes', 'boolean'],
            // [UP12] The press conferences before each match.
            'press_conferences' => ['sometimes', 'boolean'],
            // A round in two slots [X31]: minutes from the round's time to its second slot, or none.
            'second_slot_minutes' => ['sometimes', 'nullable', 'integer', 'between:'.config('game.staggered.min_minutes').','.config('game.staggered.max_minutes')],
            'starting_budget' => ['sometimes', 'integer', 'between:'.$e['starting_budget_min'].','.$e['starting_budget_max']],
            // [Sprint 27 B1] The days off with no matches (ISO weekdays in Cairo, 1 Monday to 7 Sunday), free to choose.
            'rest_days' => ['sometimes', 'array', 'max:'.(int) $c['rest_days_max']],
            'rest_days.*' => ['integer', 'between:1,7', 'distinct'],
        ];
        if ($creating) {
            $rules += [
                'template' => ['required', 'string', 'max:80'],
                'team_count' => ['sometimes', 'integer', 'between:'.$c['min_teams'].','.$c['max_teams']],
                // The creator's own time zone: the free league plays at their evening.
                'timezone' => ['sometimes', 'nullable', 'string', 'max:64'],
                'is_dev' => ['sometimes', 'boolean'],
                // [Sprint 40 C1] Or the draw: the maker chooses the teams and the players, and the draw gives each his team.
                'entry_mode' => ['sometimes', Rule::in(['pick', 'draw'])],
                'club_id' => ['required_unless:entry_mode,draw', 'nullable', 'integer'],
                'club_ids' => ['sometimes', 'array', 'max:'.$c['max_teams']],
                'club_ids.*' => ['integer', 'distinct'],
                'draw_users' => ['sometimes', 'array', 'max:'.$c['max_teams']],
                'draw_users.*' => ['string', 'max:40', 'distinct'],
                'draw_at' => ['sometimes', 'nullable', 'date'],
                // [Sprint 40 D1] The alliance tournament planned with it: 1 to 5 teams an alliance, by the draw or the maker's split.
                'alliance' => ['sometimes', 'nullable', 'array'],
                'alliance.size' => ['required_with:alliance', 'integer', 'between:'.implode(',', config('game.alliance.sizes'))],
                'alliance.assign' => ['sometimes', Rule::in(['draw', 'pick'])],
                'alliance.a' => ['sometimes', 'array'],
                'alliance.a.*' => ['string', 'max:40'],
                'alliance.b' => ['sometimes', 'array'],
                'alliance.b.*' => ['string', 'max:40'],
                'alliance.first_round_at' => ['sometimes', 'nullable', 'date'],
                'alliance.name' => ['sometimes', 'nullable', 'string', 'max:40'],
            ];
        }
        $data = $request->validate($rules);
        if (isset($data['rest_days'])) {
            $data['rest_days'] = array_map('intval', $data['rest_days']);
            sort($data['rest_days']);
        }
        if (isset($data['round_times']) && ! isset($data['rounds_per_day'])) {
            $data['rounds_per_day'] = count($data['round_times']);
        }
        if (isset($data['starts_at'])) {
            $at = Carbon::parse($data['starts_at'])->utc()->startOfMinute();
            $now = GameClock::now();
            // A minute's slack for "now" sent from a slow phone.
            if ($at->lt($now->copy()->subMinute()) || $at->gt($now->copy()->addDays($c['starts_within_days']))) {
                throw ValidationException::withMessages(['starts_at' => 'اختر موعد البدء من الآن حتى '.$c['starts_within_days'].' أيام.']);
            }
            $data['starts_at'] = $at->max($now->copy()->startOfMinute());
        }
        if ($creating) {
            $free = LeagueTiers::free($data['template'], $data['timezone'] ?? null);
            $full = $free['team_count'];
            $least = $dev ? (int) $c['min_teams'] : LeagueTiers::minClubs($full);
            if ($full > 0 && isset($data['team_count']) && ($data['team_count'] < $least || $data['team_count'] > $full)) {
                throw ValidationException::withMessages(['team_count' => "عدد الأندية من {$least} إلى {$full}."]);
            }
            $changed = LeagueTiers::changed($data, $free);
            $data += $free;
            $data['custom_coins'] = $changed && ! $dev ? LeagueTiers::cost($data['team_count']) : 0;
            $data['master_club_id'] = (int) ($data['club_id'] ?? 0);
            if (! empty($data['club_ids']) && count($data['club_ids']) !== (int) $data['team_count']) {
                throw ValidationException::withMessages(['club_ids' => 'اختر من الفرق بعدد فرق الدوري.']);
            }
            $data['fair_league'] = (bool) $data['fair_league'];
            $data['integrity'] = (bool) $data['integrity'];
            $data['press_conferences'] = (bool) $data['press_conferences'];
            $data['is_dev'] = self::devTools($request) && ($data['is_dev'] ?? false);
            unset($data['club_id'], $data['timezone']);
        }

        return $data;
    }

    /**
     * [UP9] An owner who changes a free league's settings before the start makes it customized: paid once, then.
     * Returns the coins charged (0 for a league already customized or a change that keeps it free).
     */
    private function chargeCustomization(Request $request, League $league, array $data): int
    {
        if ($league->custom_coins > 0 || $league->is_dev) {
            return 0;
        }
        $current = ['team_count' => $league->team_count, 'prep_days' => $league->prep_days, 'round_times' => $league->round_times, 'starting_budget' => $league->starting_budget,
            'fair_league' => (bool) $league->fair_league, 'integrity' => (bool) $league->integrity, 'press_conferences' => (bool) $league->press_conferences,
            'second_slot_minutes' => $league->second_slot_minutes, 'season_end_mode' => $league->season_end_mode];
        if (! LeagueTiers::changed($data, $current)) {
            return 0;
        }
        $coins = LeagueTiers::cost((int) $league->team_count);
        Wallet::post($request->user()->id, 'league_custom', -$coins, 'league_custom:'.$league->id, 'league:'.$league->id);

        return $coins;
    }

    /** Leagues made before the calendar existed (Sprint 15) get theirs the first time it is asked for. */
    private function ensureCalendar(League $league): void
    {
        if (! DB::table('fixtures')->where('season_id', $league->season->id)->exists()) {
            SeasonScheduler::build($league, $league->season);
            $league->refresh();
        }
    }

    /** Every club of the league as the calendar and table show it, by id. */
    private function clubCards(League $league): array
    {
        return Club::where('league_id', $league->id)->with('user')->get()->mapWithKeys(fn (Club $c) => [$c->id => [
            'id' => $c->id, 'name' => $c->name, 'code' => $c->code, 'strength_cp' => (int) $c->strength_snapshot,
            'crest_url' => Crests::url($c->master_club_id), 'coach' => $c->user?->name,
        ]])->all();
    }

    private function seasonData(League $league): array
    {
        $s = $league->season;
        $windows = DB::table('transfer_windows')->where('season_id', $s->id)->get()->map(fn ($w) => [
            'kind' => $w->kind, 'opens_at' => Carbon::parse($w->opens_at, 'UTC')->toIso8601ZuluString(), 'closes_at' => Carbon::parse($w->closes_at, 'UTC')->toIso8601ZuluString(),
        ]);

        return [
            'number' => $s->number, 'status' => $s->status, 'rounds' => $s->rounds, 'rounds_played' => $s->rounds_played,
            'lock_from_round' => $s->lock_from_round, 'starts_at' => $s->starts_at->toIso8601ZuluString(),
            'ends_at' => $s->ends_at ? Carbon::parse($s->ends_at, 'UTC')->toIso8601ZuluString() : null,
            'winter_break_on' => $s->winter_break_on?->toDateString(), 'windows' => $windows, 'timer_scale' => $league->timer_scale,
        ];
    }

    /** My place in this league's current season. */
    private function membership(User $user, League $league): LeagueMembership
    {
        $m = LeagueMembership::where('league_id', $league->id)->where('season_id', $league->season->id)
            ->where('user_id', $user->id)->whereNull('left_at')->first();
        abort_unless($m, 403, 'ليس لديك فريق في هذا الدوري.');

        return $m;
    }

    private function owner(User $user, League $league): void
    {
        abort_unless($league->isOwner($user), 403, 'هذا لمنشئ الدوري فقط.');
    }

    /** The owner, its coaches, and anyone who asked to join (and was not turned down) see the league. */
    private function visible(User $user, League $league): void
    {
        $asked = LeagueJoinRequest::where('league_id', $league->id)->where('user_id', $user->id)->where('status', '!=', 'rejected')->exists();
        $coach = LeagueMembership::where('league_id', $league->id)->where('user_id', $user->id)->exists();
        // [Sprint 40 C1] A player named for the league's draw sees it before he has a team.
        abort_unless($league->isOwner($user) || $asked || $coach || Entries::isEntrant($league->id, $user->id), 404);
    }

    private function approvedOnly(User $user, League $league): void
    {
        $this->visible($user, $league);
        abort_unless(Joining::approved($user, $league), 403, 'ينتظر طلبك موافقة منشئ الدوري.');
    }

    private function leagueData(League $l, User $user): array
    {
        $approved = Joining::approved($user, $l);
        $season = $l->season;
        $mine = Club::where('league_id', $l->id)->where('user_id', $user->id)->value('id');

        return [
            'id' => $l->id, 'name' => $l->name, 'template' => $l->template,
            // [Sprint 29] A tournament: its kind, shape and template.
            'kind' => $l->kind ?? 'league', 'format' => $l->format, 'tournament_template' => $l->tournament_template,
            // The code is shared by the owner and its coaches; a coach still waiting does not need it.
            'code' => $approved ? $l->code : null,
            'team_count' => $l->team_count, 'rounds_per_day' => $l->rounds_per_day, 'round_times' => $l->round_times,
            'rest_days' => array_values($l->rest_days ?? []),
            'prep_days' => $l->prep_days, 'season_end_mode' => $l->season_end_mode,
            'starts_at' => $l->starts_at->toIso8601ZuluString(), 'starting_budget' => (int) $l->starting_budget,
            // The live draw [X26]: when, and whether it has been drawn.
            'draw_at' => $l->draw_at?->toIso8601ZuluString(), 'drawn_at' => $l->drawn_at?->toIso8601ZuluString(),
            'fair_league' => $l->fair_league, 'integrity' => (bool) $l->integrity, 'press_conferences' => (bool) $l->press_conferences, 'custom_coins' => (int) $l->custom_coins,
            'second_slot_minutes' => $l->second_slot_minutes ? (int) $l->second_slot_minutes : null, 'is_dev' => $l->is_dev,
            // The FA's verdicts of the last day, as a breaking headline [X28].
            'headlines' => $l->integrity ? Integrity::headlines($l->id) : [], 'status' => $l->status, 'locked' => $l->isLocked(),
            'owner' => $l->owner ? ['id' => $l->owner->id, 'name' => $l->owner->name] : null,
            'is_owner' => $l->isOwner($user),
            // [Sprint 30 P5] An alliance tournament to show (else its link is the owner's alone, to make one).
            'has_alliance' => DB::table('alliance_tournaments')->where('league_id', $l->id)->whereIn('status', ['pending', 'running', 'finished'])->exists(),
            'my_club_id' => $mine,
            // [Sprint 40 C1] pick (each coach takes his team) or draw (the draw gives each named player his team).
            'entry_mode' => Entries::mode($l),
            'my_request' => $l->isOwner($user) ? null : LeagueJoinRequest::where('league_id', $l->id)->where('user_id', $user->id)->value('status'),
            'coaches' => $coaches = Club::where('league_id', $l->id)->whereNotNull('user_id')->count(),
            'free_clubs' => $l->team_count - $coaches,
            'pending_requests' => $l->isOwner($user) ? LeagueJoinRequest::where('league_id', $l->id)->where('status', 'pending')->count() : null,
            // [Sprint 21 E2.3] With the member's number, so a friend who signs up from it counts for their gift.
            'invite_url' => $approved ? url('/join/'.$l->code).'?ref='.$user->account_no : null,
            'me' => $this->presence($l, $user),
            // Coaches this season, and who left and why: every member sees a kick's reason [PLAN 2.1].
            'members' => $approved ? $this->members($l, $season?->id, $l->isOwner($user)) : [],
            'departures' => $approved ? $this->departures($season?->id) : [],
            'season' => $season ? [
                'number' => $season->number, 'status' => $season->status, 'rounds' => $season->rounds,
                'rounds_played' => $season->rounds_played, 'lock_from_round' => $season->lock_from_round,
                'join_open' => $l->status !== 'finished' && ! $season->inLastQuarter(),
            ] : null,
        ];
    }

    /** [Sprint 43 W1] The coach signs his contract with his club for this season. */
    public function signContract(Request $request, League $league): JsonResponse
    {
        $m = $league->season ? LeagueMembership::where('league_id', $league->id)->where('season_id', $league->season->id)
            ->where('user_id', $request->user()->id)->whereNull('left_at')->first() : null;
        abort_unless($m, 403, 'لست مدرباً في هذا الدوري.');
        Contract::sign($league, $m);

        return response()->json(['ok' => true]);
    }

    private function presence(League $l, User $user): ?array
    {
        $m = $l->season ? LeagueMembership::where('league_id', $l->id)->where('season_id', $l->season->id)->where('user_id', $user->id)->whereNull('left_at')->first() : null;
        if (! $m) {
            return null;
        }

        return [
            'membership_id' => $m->id,
            'on_holiday' => Presence::onHoliday($m),
            'vacation_until' => $m->vacation_until?->toIso8601ZuluString(),
            'vacation_used' => $m->vacation_from !== null,
            'vacation_requested' => $m->vacation_requested_at !== null,
            'account_vacation' => (bool) $user->onVacation(),
            'absence_warning' => $m->absence_warned_at !== null,
            // When the club goes back to a bot if nothing changes: only once the season counts absence.
            'away_deadline' => ($since = Presence::quietSince($m, $l->season->starts_at))
                ? $since->copy()->addDays(config('game.league.absence_days'))->toIso8601ZuluString() : null,
            // [Sprint 43 W1] The contract waiting for his signature this season, or null.
            'contract' => Contract::pending($l, $m),
        ];
    }

    private function members(League $l, ?int $seasonId, bool $owner): array
    {
        return LeagueMembership::where('season_id', $seasonId)->whereNull('left_at')->with('user', 'club')->orderBy('joined_at')->get()
            ->map(fn (LeagueMembership $m) => [
                'id' => $m->id,
                'user' => ['id' => $m->user_id, 'name' => $m->user?->name, 'username' => $m->user?->username, 'avatar_url' => $m->user?->avatarUrl(), 'official' => Username::official($m->user?->username), 'verified' => $m->user?->account_verified_at !== null],
                'club' => $m->club ? ['id' => $m->club->id, 'name' => $m->club->name] : null,
                'is_owner' => $m->user_id === $l->owner_id,
                'on_holiday' => Presence::onHoliday($m),
                // A holiday request waiting for the owner, with its reason: only the owner sees it [X4].
                'vacation_request' => $owner && $m->vacation_requested_at
                    ? ['days' => (int) $m->vacation_request_days, 'reason' => $m->vacation_reason, 'at' => $m->vacation_requested_at->toIso8601ZuluString()] : null,
                'joined_at' => $m->joined_at->toIso8601ZuluString(),
                // The owner sees who has been quiet; coaches do not watch each other.
                'last_active_at' => $owner ? $m->last_active_at?->toIso8601ZuluString() : null,
            ])->all();
    }

    private function departures(?int $seasonId): array
    {
        return LeagueMembership::where('season_id', $seasonId)->whereNotNull('left_at')->with('user', 'club')->orderByDesc('left_at')->get()
            ->map(fn (LeagueMembership $m) => [
                'user' => $m->user?->name ?? 'حساب محذوف',
                'club' => $m->club?->name,
                'reason' => $m->left_reason,
                'kick_reason' => $m->kick_reason,
                'left_at' => $m->left_at->toIso8601ZuluString(),
            ])->all();
    }

    private function clubData(Club $c, ?Collection $objectives = null): array
    {
        return [
            'id' => $c->id, 'name' => $c->name, 'code' => $c->code, 'colors' => [$c->color_primary, $c->color_secondary],
            'crest_url' => Crests::url($c->master_club_id),
            'strength_cp' => (int) $c->strength_snapshot,
            'coach' => $c->user ? ['id' => $c->user->id, 'name' => $c->user->name, 'official' => Username::official($c->user->username), 'verified' => $c->user->account_verified_at !== null] : null,
            'bot' => $c->isBot(),
            'balance' => (int) $c->balance,
            'squad_value' => (int) $c->squad_value,
            'players_count' => (int) $c->players_count,
            // This season's objectives, shown when a coach picks a team [PLAN 2.20, Sprint 33].
            'objectives' => $this->objectives($c, $objectives),
        ];
    }

    /** This season's objectives of every club in the league, by club then competition; null before the first season. */
    private function objectivesOf(int $leagueId): ?Collection
    {
        $season = DB::table('seasons')->where('league_id', $leagueId)->orderByDesc('number')->value('id');
        if (! $season) {
            return null;
        }
        if (! DB::table('club_objectives')->where('season_id', $season)->exists()) {
            Objectives::set($season);   // a league made before Sprint 33
        }

        return DB::table('club_objectives')->where('season_id', $season)->get()->groupBy('club_id')->map(fn ($rows) => $rows->keyBy('competition'));
    }

    private function objectives(Club $c, ?Collection $all = null): ?array
    {
        $all ??= $this->objectivesOf($c->league_id);
        if (! $all) {
            return null;
        }
        $o = $all[$c->id] ?? collect();

        return isset($o['league'], $o['cup']) ? [
            'league' => ['target' => (int) $o['league']->target, 'kind' => $o['league']->kind],
            'cup' => ['target' => $o['cup']->target],
        ] : null;
    }

    private function requestData(LeagueJoinRequest $r): array
    {
        return [
            'id' => $r->id, 'league_id' => $r->league_id, 'status' => $r->status,
            'user' => $r->relationLoaded('user') && $r->user ? ['id' => $r->user->id, 'name' => $r->user->name] : null,
            'created_at' => $r->created_at?->toIso8601ZuluString(),
            'decided_at' => $r->decided_at?->toIso8601ZuluString(),
        ];
    }
}
