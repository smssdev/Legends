"""The 2026-27 players [data 2027]: EA FC 27's men (snapshot 12 September 2026, after the summer window) in the shape of
the EA FC 26 files, so data:import --data-version=2027 reads them as it reads data/ea-fc26.

    python3 tools/data/build_fc27.py <players.csv or EA_FC_ANALYSIS-main.zip> [--tm <football-datasets-main.zip>]

The source is LakshmiKanth11/EA_FC_ANALYSIS (its data/players.csv: men and women together, one row a player). Only
"Men's Football" is kept; the columns are renamed to EA's names, the birth date turned to YYYY-MM-DD, the age taken on
1 January 2027 (the middle of the season), the foot to 1 and 2 as in the FC 26 files, the alternate positions joined
with commas, and the PlayStyles split into the plain ones and the "+" ones.

The leagues keep the names the game already knows (leagues.csv, club_logos.csv and leagueAtlas.ts read them): FC 27
calls the Danish league "Metropolitan Division", the Polish "Ekstraklasa" and so on (LEAGUES below). A few clubs lost
their accented letters in the source (CLUBS below).

--tm reads Transfermarkt's player_profiles (salimt/football-datasets) and moves a player whose "joined" date is after
the EA snapshot to his new club, when that club is in the game. The football-datasets of 2026-12 stop at 2025-09, a
year before the snapshot, so it moves nobody today; it is kept for a newer dump (the winter window).
"""
import collections
import csv
import datetime
import io
import os
import re
import sys
import unicodedata
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'data', 'ea-fc27')
SNAPSHOT = datetime.date(2026, 9, 12)
AGE_ON = datetime.date(2027, 1, 1)
MIN_SQUAD = 18

# FC 27's league name: the name the game already uses.
LEAGUES = {
    'Metropolitan Division': '3F Superliga',
    'Ekstraklasa': 'PKO BP Ekstraklasa',
    'Isuzu UTE A League': 'A-League',
    "SSE Airtricity Men's Premier Division": 'SSE Airtricity PD',
    'Scottish Premiership': 'Scottish Prem',
    'CONMEBOL Libertadores': 'Libertadores',
    'CONMEBOL Sudamericana': 'Sudamericana',
}
# Clubs whose accented letters the source dropped.
CLUBS = {
    'Club Len': 'Club León', 'FC Jurez': 'FC Juárez', 'Quertaro FC': 'Querétaro FC', 'Atltico de SL': 'Atlético de SL',
    'Alianza Atltico': 'Alianza Atlético', 'Macar': 'Macará',
}
POSITIONS = {'GK', 'CB', 'RB', 'LB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'ST', 'LW', 'RW'}
TYPE = {'GK': 'Defense', 'CB': 'Defense', 'RB': 'Defense', 'LB': 'Defense', 'CDM': 'Midfielder', 'CM': 'Midfielder',
        'CAM': 'Midfielder', 'LM': 'Midfielder', 'RM': 'Midfielder', 'ST': 'Attack', 'LW': 'Attack', 'RW': 'Attack'}
HEAD = ['id', 'rank', 'overallRating', 'firstName', 'lastName', 'commonName', 'birthdate', 'height', 'weight', 'skillMoves',
        'weakFootAbility', 'preferredFoot', 'position', 'positionType', 'alternatePositions', 'nationality', 'team', 'leagueName',
        'playStyles', 'playStylesPlus', 'age']
OUTFIELD = HEAD + ['pac', 'sho', 'pas', 'dri', 'def', 'phy', 'acceleration', 'sprintSpeed', 'finishing', 'shotPower', 'longShots',
                   'volleys', 'penalties', 'positioning', 'shortPassing', 'longPassing', 'curve', 'freeKickAccuracy', 'crossing',
                   'vision', 'dribbling', 'ballControl', 'agility', 'balance', 'reactions', 'composure', 'interceptions',
                   'defensiveAwareness', 'standingTackle', 'slidingTackle', 'headingAccuracy', 'aggression', 'jumping', 'stamina',
                   'strength']
KEEPERS = HEAD + ['gkDiving', 'gkHandling', 'gkKicking', 'gkPositioning', 'gkReflexes']
# EA's column: the source's column.
FROM = {
    'pac': 'pace', 'sho': 'shooting', 'pas': 'passing', 'dri': 'dribbling', 'def': 'defending', 'phy': 'physicality',
    'acceleration': 'movement_acceleration', 'sprintSpeed': 'movement_sprint_speed', 'finishing': 'attacking_finishing',
    'shotPower': 'power_shot_power', 'longShots': 'power_long_shots', 'volleys': 'attacking_volleys',
    'penalties': 'mentality_penalties', 'positioning': 'mentality_positioning', 'shortPassing': 'attacking_short_passing',
    'longPassing': 'skill_long_passing', 'curve': 'skill_curve', 'freeKickAccuracy': 'skill_fk_accuracy',
    'crossing': 'attacking_crossing', 'vision': 'mentality_vision', 'dribbling': 'skill_dribbling',
    'ballControl': 'skill_ball_control', 'agility': 'movement_agility', 'balance': 'movement_balance',
    'reactions': 'movement_reactions', 'composure': 'mentality_composure', 'interceptions': 'mentality_interceptions',
    'defensiveAwareness': 'defending_awareness', 'standingTackle': 'defending_standing_tackle',
    'slidingTackle': 'defending_sliding_tackle', 'headingAccuracy': 'attacking_heading_accuracy',
    'aggression': 'mentality_aggression', 'jumping': 'power_jumping', 'stamina': 'power_stamina', 'strength': 'power_strength',
    'gkDiving': 'goalkeeping_diving', 'gkHandling': 'goalkeeping_handling', 'gkKicking': 'goalkeeping_kicking',
    'gkPositioning': 'goalkeeping_positioning', 'gkReflexes': 'goalkeeping_reflexes',
}


def read_csv(path, inner):
    """A CSV on disk, or the file in a zip whose path ends with `inner`."""
    if path.endswith('.zip'):
        with zipfile.ZipFile(path) as z:
            name = next(n for n in z.namelist() if n.endswith(inner))
            return list(csv.DictReader(io.TextIOWrapper(z.open(name), encoding='utf-8')))
    with open(path, encoding='utf-8') as f:
        return list(csv.DictReader(f))


def iso(dmy):
    d, m, y = dmy.split('-')
    return f'{y}-{m}-{d}'


def age(born):
    b = datetime.date.fromisoformat(born)
    return AGE_ON.year - b.year - ((AGE_ON.month, AGE_ON.day) < (b.month, b.day))


def plain(s):
    s = unicodedata.normalize('NFKD', s or '')
    return re.sub(r'[^a-z ]', '', ''.join(c for c in s if not unicodedata.combining(c)).lower().replace('-', ' ')).split()


def convert(r):
    pos = r['position']
    styles = [s.strip() for s in r['playstyles'].split(',') if s.strip()]
    born = iso(r['birthdate'])
    out = {
        'id': r['player_id'], 'rank': '', 'overallRating': r['overall_rating'], 'firstName': r['first_name'],
        'lastName': r['last_name'], 'commonName': r['common_name'], 'birthdate': born, 'height': r['height_cm'],
        'weight': r['weight_kg'], 'skillMoves': r['skill_moves'], 'weakFootAbility': r['weak_foot'],
        'preferredFoot': '2' if r['preferred_foot'] == 'Left' else '1', 'position': pos, 'positionType': TYPE[pos],
        'alternatePositions': ','.join(p for p in r['alternate_positions'].split() if p in POSITIONS and p != pos),
        'nationality': r['nationality'], 'team': CLUBS.get(r['club'], r['club']),
        'leagueName': LEAGUES.get(r['league'], r['league']),
        'playStyles': ','.join(s for s in styles if not s.endswith('+')),
        'playStylesPlus': ','.join(s for s in styles if s.endswith('+')), 'age': age(born),
    }
    for k, v in FROM.items():
        out[k] = r[v]
    return out


def transfers(players, tm_path):
    """Moves each player Transfermarkt shows at a new club after the snapshot, when that club is in the game."""
    profiles = read_csv(tm_path, 'player_profiles/player_profiles.csv')
    by_key = collections.defaultdict(list)
    for p in profiles:
        name = re.sub(r'\s*\(\d+\)$', '', p['player_name'])
        by_key[(p['date_of_birth'], plain(name)[-1] if plain(name) else '')].append(p)
    matched = {}
    for r in players:
        last = plain(r['lastName'] or r['commonName'])
        hits = by_key.get((r['birthdate'], last[-1] if last else ''), [])
        if len(hits) == 1:
            matched[r['id']] = hits[0]
    # Each Transfermarkt club is the game's club most of its matched players are at.
    votes = collections.defaultdict(collections.Counter)
    for r in players:
        p = matched.get(r['id'])
        if p and p['current_club_id']:
            votes[p['current_club_id']][r['team']] += 1
    club = {}
    for tm_id, v in votes.items():
        (team, n), total = v.most_common(1)[0], sum(v.values())
        if n >= 5 and n * 2 > total:
            club[tm_id] = team
    league = {r['team']: r['leagueName'] for r in players}
    size = collections.Counter(r['team'] for r in players)
    moved = 0
    for r in players:
        p = matched.get(r['id'])
        if not p or not p['joined'] or p['joined'] <= SNAPSHOT.isoformat():
            continue
        to = club.get(p['current_club_id'])
        if to and to != r['team'] and size[r['team']] > MIN_SQUAD:
            size[r['team']] -= 1
            size[to] += 1
            r['team'], r['leagueName'] = to, league[to]
            moved += 1
    print(f'Transfermarkt: {len(matched)} players matched, {len(club)} clubs mapped, {moved} moved after {SNAPSHOT}', file=sys.stderr)


def pad(players):
    """A club FC 27 lists with fewer than 18 men (A-League, Moreirense) keeps a playing squad: the FC 26 players it had
    then who are in no FC 27 club now, a year older, until it has 18 and a keeper. They are the only men FC 27 has not
    placed anywhere else, so nobody plays for two clubs."""
    old = []
    for f in ('ea_fc26_outfield.csv', 'ea_fc26_goalkeepers.csv'):
        with open(os.path.join(ROOT, 'data', 'ea-fc26', f), encoding='utf-8') as h:
            old += list(csv.DictReader(h))
    there = {r['id'] for r in players}
    squads = collections.defaultdict(list)
    for r in players:
        squads[r['team']].append(r)
    added = []
    for team, rows in squads.items():
        if rows[0]['leagueName'] in ('Libertadores', 'Sudamericana'):
            continue
        spare = sorted((r for r in old if r['team'] == team and r['id'] not in there), key=lambda r: -int(r['overallRating']))
        spare.sort(key=lambda r: r['position'] != 'GK' or any(x['position'] == 'GK' for x in rows))
        for r in spare:
            if len(rows) >= MIN_SQUAD and any(x['position'] == 'GK' for x in rows):
                break
            r = dict(r, leagueName=rows[0]['leagueName'], age=int(r['age']) + 1)
            rows.append(r)
            players.append(r)
            there.add(r['id'])
            added.append(team)
    print(f'From FC 26 to fill short squads: {len(added)} players for {len(set(added))} clubs', file=sys.stderr)


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    tm = args[args.index('--tm') + 1] if '--tm' in args else None
    src = read_csv(args[0], 'data/players.csv')
    men = [r for r in src if r['gender'] == "Men's Football" and r['position'] in POSITIONS and r['birthdate']]
    players = [convert(r) for r in men]
    if tm:
        transfers(players, tm)
    pad(players)
    players.sort(key=lambda r: (-int(r['overallRating']), int(r['id'])))
    for i, r in enumerate(players, 1):
        r['rank'] = i

    os.makedirs(OUT, exist_ok=True)
    for name, head, keep in (('ea_fc27_outfield.csv', OUTFIELD, lambda r: r['position'] != 'GK'),
                             ('ea_fc27_goalkeepers.csv', KEEPERS, lambda r: r['position'] == 'GK')):
        with open(os.path.join(OUT, name), 'w', newline='', encoding='utf-8') as f:
            w = csv.DictWriter(f, fieldnames=head, extrasaction='ignore', lineterminator='\n')
            w.writeheader()
            w.writerows(r for r in players if keep(r))

    # What data:import will keep: 18 players and a keeper (the cups are skipped there).
    squads = collections.defaultdict(list)
    for r in players:
        squads[(r['leagueName'], r['team'])].append(r['position'])
    short = sorted(f'{l} / {t} ({len(p)})' for (l, t), p in squads.items() if len(p) < MIN_SQUAD or 'GK' not in p)
    leagues = collections.Counter(l for l, _ in squads)
    print(f'{len(players)} men ({len(src) - len(men)} rows left out) in {len(squads)} clubs and {len(leagues)} leagues, written to {OUT}')
    print('Short of a squad (data:import skips them):', ', '.join(short) or 'none')


if __name__ == '__main__':
    main()
