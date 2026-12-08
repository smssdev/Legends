<?php

namespace App\Auth;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * The web sessions, wherever they are kept. On our server they are in Redis, where they can't be found by account
 * [audit 1.1]: so each account has an epoch, every session keeps the one it signed in with, and a session whose epoch
 * is behind the account's is signed out on its next request (App\Http\Middleware\SessionEpoch).
 */
class Sessions
{
    public const KEY = 'glm_epoch';

    /** Signs an account out of every browser: the sessions (in the database or Redis) and the remember-me cookies. */
    public static function forget(int $userId): void
    {
        DB::table('users')->where('id', $userId)->update(['session_epoch' => DB::raw('session_epoch + 1'), 'remember_token' => Str::random(60)]);
        DB::connection(config('session.connection'))->table(config('session.table', 'sessions'))->where('user_id', $userId)->delete();
    }

    /** At sign-in: this session belongs to the account's current epoch. */
    public static function stamp(Request $request, object $user): void
    {
        if ($request->hasSession()) {
            $request->session()->put(self::KEY, self::epoch((int) $user->getAuthIdentifier()));
        }
    }

    /** Whether this session was signed in before the account was last signed out everywhere. */
    public static function stale(Request $request, int $userId): bool
    {
        return (int) $request->session()->get(self::KEY, 0) !== self::epoch($userId);
    }

    /** The account's epoch as stored now (a model kept in memory may be older). */
    private static function epoch(int $userId): int
    {
        return (int) DB::table('users')->where('id', $userId)->value('session_epoch');
    }
}
