<?php

namespace App\Console\Commands;

use App\Auth\Username;
use App\Models\User;
use Illuminate\Console\Command;

/**
 * [Sprint 80 A1, the owner 2026-12-06] On the server only: give an account one of the developers' names (Owner-Suliman,
 * Owner-Sizar), the official badge and the whole admin panel. `php artisan admin:owner <username|email|id> Owner-Suliman`.
 * The name goes back to its account if another wore it. No password is read or written here.
 */
class AdminOwner extends Command
{
    protected $signature = 'admin:owner {account : the account\'s username, email or id} {name : Owner-Suliman or Owner-Sizar}';

    protected $description = 'Give an account a developer\'s name and the full admin panel';

    public function handle(): int
    {
        $names = config('game.account.official_usernames');
        $name = collect($names)->first(fn ($n) => strcasecmp($n, (string) $this->argument('name')) === 0);
        if (! $name) {
            $this->error('The name is one of: '.implode(', ', $names));

            return self::FAILURE;
        }
        $key = trim((string) $this->argument('account'));
        $user = User::query()->where(fn ($q) => $q->where('username', strtolower($key))->orWhere('email', strtolower($key))
            ->when(ctype_digit($key), fn ($q) => $q->orWhere('id', (int) $key)))->first();
        if (! $user) {
            $this->error('No such account.');

            return self::FAILURE;
        }
        $lower = strtolower($name);
        User::where('username', $lower)->where('id', '!=', $user->id)->get()
            ->each(fn (User $other) => $other->forceFill(['username' => Username::free($other->name.' '.strtok((string) $other->email, '@'))])->save());
        $user->forceFill(['username' => $lower, 'role' => 'admin', 'admin_scope' => null])->save();
        $this->info("{$name} is account {$user->id}: full admin.");

        return self::SUCCESS;
    }
}
