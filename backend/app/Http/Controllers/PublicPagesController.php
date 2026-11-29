<?php

namespace App\Http\Controllers;

use App\Content\PublicPages;
use App\Http\Security\SecurityPolicy;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * [Sprint 76 W1] The reading pages as whole HTML (App\Content\PublicPages): the crawlers read every word, the app
 * starts over it. A page that is not there (an unknown article, a closed newspaper) is the app's «not found», 404.
 */
class PublicPagesController extends Controller
{
    public function show(Request $request): Response
    {
        $path = '/'.trim($request->path(), '/');
        $l = $request->query('lang') === 'en' ? 'en' : 'ar';
        $page = PublicPages::page($path, $l) ?? ['title' => $l === 'en' ? 'Page not found | Game Legend Manager' : 'الصفحة غير موجودة | Game Legend Manager',
            'description' => '', 'body' => '', 'noindex' => true, 'missing' => true];
        $html = PublicPages::html($path, $l, $page);
        $headers = ['Content-Type' => 'text/html; charset=UTF-8', 'Cache-Control' => 'no-cache', 'Vary' => 'Accept-Encoding'];
        // The page's inline scripts (the splash, the theme) by their hashes, as router.php sends the built pages.
        foreach (SecurityPolicy::headers($request->isSecure(), SecurityPolicy::inlineScriptHashes($html)) as $name => $value) {
            if (str_starts_with($name, 'Content-Security-Policy')) {
                $headers[$name] = $value;
            }
        }

        return response($html, empty($page['missing']) ? 200 : 404, $headers);
    }

    public function sitemap(): Response
    {
        return response(PublicPages::sitemap(), 200, ['Content-Type' => 'application/xml; charset=UTF-8', 'Cache-Control' => 'public, max-age=3600']);
    }
}
