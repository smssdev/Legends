<?php

namespace App\Http\Middleware;

use App\Auth\Sessions;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * [audit 1.1] A browser session from before its account was signed out everywhere (suspended, its password reset,
 * taken back with Google, deleted) is signed out here, whichever store keeps the sessions.
 */
class SessionEpoch
{
    public function handle(Request $request, Closure $next): Response
    {
        $guard = Auth::guard('web');
        $id = $request->hasSession() ? $request->session()->get($guard->getName()) : null;
        if ($id && Sessions::stale($request, (int) $id)) {
            $guard->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            if ($request->is('api/*', 'broadcasting/*')) {
                abort(401, 'انتهت جلستك، سجّل الدخول من جديد.');
            }
        }

        return $next($request);
    }
}
