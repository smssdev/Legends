<?php

namespace App\Http\Controllers\Api;

use App\Content\Articles;
use App\Content\SitePages;
use App\Http\Controllers\Controller;
use App\League\PublicNewspaper;
use App\Models\League;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * [Sprint 76] The site's public reading for the web's pages, open to everyone: the articles, «من نحن» and «تواصل
 * معنا», and the league newspapers their owners opened. The same words the server writes into the HTML for the
 * crawlers (App\Content\PublicPages). The language is the request's (SetLocale).
 */
class PublicContentController extends Controller
{
    public function articles(): JsonResponse
    {
        return response()->json(['articles' => Articles::index(self::lang())]);
    }

    public function article(string $slug): JsonResponse
    {
        $a = Articles::find($slug, self::lang());
        abort_if($a === null, 404, 'المقال غير موجود.');

        return response()->json(['article' => $a]);
    }

    public function page(string $name): JsonResponse
    {
        $p = SitePages::find($name, self::lang());
        abort_if($p === null, 404, 'الصفحة غير موجودة.');

        return response()->json(['page' => $p]);
    }

    public function newspapers(): JsonResponse
    {
        return response()->json(['newspapers' => PublicNewspaper::list()]);
    }

    public function newspaper(Request $request, League $league): JsonResponse
    {
        $round = $request->validate(['round' => 'nullable|integer|min:1'])['round'] ?? null;
        $paper = PublicNewspaper::show($league, $round);
        abort_if($paper === null, 404, 'هذه الصحيفة ليست مفتوحة للجميع.');

        return response()->json($paper);
    }

    private static function lang(): string
    {
        return app()->getLocale() === 'en' ? 'en' : 'ar';
    }
}
