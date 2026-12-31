<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Paksa semua request API meminta respons JSON:
 * - error autentikasi menjadi 401 JSON (bukan redirect route('login')),
 * - error validasi menjadi 422 JSON,
 * tanpa bergantung pada header Accept dari klien.
 */
class ForceJsonResponse
{
    public function handle(Request $request, Closure $next): Response
    {
        $request->headers->set('Accept', 'application/json');

        return $next($request);
    }
}
