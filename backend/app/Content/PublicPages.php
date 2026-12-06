<?php

namespace App\Content;

use App\Ads\AdSense;
use App\Assistant\PublicGuide;
use App\League\PublicNewspaper;
use App\Models\League;

/**
 * [Sprint 76 W1] The site's reading pages, written whole by the server into the web app's own index.html, as the
 * build does for its fixed pages (web/scripts/seo.mjs, X97): the crawlers (Google's and AdSense's among them) read
 * the full text without running the app, and a visitor gets the app, which takes over #app and shows the same words
 * from the API. One place for each page's title, description, address and words:
 *   /articles and /articles/{slug}, /about, /contact, /guide/{section}, /news and /news/{league}.
 * Arabic by default, English with ?lang=en (index.en.html), each its own canonical with the other as its alternate.
 */
class PublicPages
{
    /** @return array{title: string, description: string, body: string, type?: string, noindex?: bool, ld?: array}|null */
    public static function page(string $path, string $l): ?array
    {
        $en = $l === 'en';
        $t = fn (string $ar, string $english) => $en ? $english : $ar;
        $brand = ' | Game Legend Manager';

        if ($path === '/articles') {
            $list = Articles::index($l);

            return ['title' => $t('مقالات المدرب الأسطورة: التكتيك والتدريب وإدارة النادي', 'Game Legend Manager articles: tactics, training and running a club'),
                'description' => $t('مقالات أصلية عن إدارة فرق كرة القدم: التشكيلة والتكتيك والتدريب والسوق والمالية، وكيف تعمل في لعبة المدرب الأسطورة.',
                    'Original articles on running a football team: the lineup, tactics, training, the market and the money, and how each works in Game Legend Manager.'),
                'body' => '<h1>'.e($t('المقالات', 'Articles')).'</h1>'.implode('', array_map(fn ($a) => '<article><h2><a href="'.self::href('/articles/'.$a['slug'], $l).'">'.e($a['title']).'</a></h2><p>'.e($a['summary']).'</p></article>', $list)),
                'ssr' => ['path' => $path, 'lang' => $l, 'data' => ['articles' => $list]]];
        }
        if (preg_match('#^/articles/([a-z0-9-]{1,80})$#', $path, $m)) {
            $a = Articles::find($m[1], $l);
            if ($a === null) {
                return null;
            }

            return ['title' => $a['title'].$brand, 'description' => $a['summary'], 'type' => 'article',
                'body' => '<article><h1>'.e($a['title']).'</h1><p><time datetime="'.e($a['date']).'">'.e($a['date']).'</time></p>'.self::blocks($a['body']).'</article>'
                    .self::links(array_map(fn ($r) => ['/articles/'.$r['slug'], $r['title']], $a['related']), $t('اقرأ أيضاً', 'Read also'), $l),
                'ssr' => ['path' => $path, 'lang' => $l, 'data' => ['article' => $a]],
                'ld' => ['@context' => 'https://schema.org', '@type' => 'Article', 'headline' => $a['title'], 'description' => $a['summary'],
                    'datePublished' => $a['date'], 'inLanguage' => $l, 'author' => ['@type' => 'Organization', 'name' => 'Game Legend Manager'],
                    'publisher' => ['@type' => 'Organization', 'name' => 'Game Legend Manager', 'logo' => ['@type' => 'ImageObject', 'url' => url('/icon-512.png')]],
                    'mainEntityOfPage' => self::url('/articles/'.$a['slug'], $l)]];
        }
        if (in_array(ltrim($path, '/'), SitePages::NAMES, true)) {
            $p = SitePages::find(ltrim($path, '/'), $l);
            $channels = implode('', array_map(fn ($c) => '<li><a href="'.e($c['url']).'" rel="nofollow">'.e($c['value']).'</a></li>', $p['channels'] ?? []));

            return ['title' => $p['title'].$brand, 'description' => $p['summary'],
                'body' => '<h1>'.e($p['title']).'</h1><p>'.e($p['summary']).'</p>'.self::blocks($p['body']).($channels ? '<ul>'.$channels.'</ul>' : ''),
                'ssr' => ['path' => $path, 'lang' => $l, 'data' => ['page' => $p]]];
        }
        if ($path === '/guide') {
            $sections = PublicGuide::sections($l);
            $body = '<h1>'.e($t('طريقة اللعب: دليل Game Legend Manager الكامل', 'How to play: the complete Game Legend Manager guide')).'</h1>';
            $body .= '<p>'.e($t('دليل المدرب الأسطورة كاملاً: كيف تبني ناديك، وتختار تكتيكك، وتدرّب لاعبيك، وتدير السوق والملعب والمالية، وتعيش المباراة مباشرة.',
                'The complete Game Legend Manager guide: how to build your club, choose your tactics, train your players, run the market, stadium and money, and live every match.')).'</p>';
            $body .= self::links(array_map(fn ($o) => ['/guide/'.$o['id'], $o['title']], $sections), $t('أقسام الدليل', 'Guide sections'), $l);
            foreach ($sections as $s) {
                $body .= '<section><h2><a href="'.self::href('/guide/'.$s['id'], $l).'">'.e($s['title']).'</a></h2>';
                foreach ($s['topics'] as $x) {
                    $body .= '<article><h3>'.e($x['q']).'</h3>'.implode('', array_map(fn ($p) => '<p>'.e($p).'</p>', array_filter(explode("\n", $x['a'])))).'</article>';
                }
                $body .= '</section>';
            }

            return ['title' => $t('طريقة اللعب: دليل Game Legend Manager الكامل', 'How to play: the complete Game Legend Manager guide'),
                'description' => $t('دليل المدرب الأسطورة كاملاً: كيف تبني ناديك، وتختار تكتيكك، وتدرّب لاعبيك، وتدير السوق والملعب والمالية، وتعيش المباراة مباشرة.',
                    'The complete Game Legend Manager guide: how to build your club, choose your tactics, train your players, run the market, stadium and money, and live every match.'),
                'body' => $body,
                'ssr' => ['path' => '/guide', 'lang' => $l, 'data' => ['sections' => $sections]]];
        }
        if (preg_match('#^/guide/([a-z]{1,20})$#', $path, $m)) {
            $sections = PublicGuide::sections($l);
            $s = collect($sections)->firstWhere('id', $m[1]);
            if ($s === null) {
                return null;
            }
            $topics = implode('', array_map(fn ($x) => '<h2>'.e($x['q']).'</h2>'.implode('', array_map(fn ($p) => '<p>'.e($p).'</p>', array_filter(explode("\n", $x['a'])))), $s['topics']));

            return ['title' => $t("طريقة اللعب: {$s['title']}", "How to play: {$s['title']}").$brand,
                'description' => mb_substr(trim(preg_replace('/\s+/u', ' ', $s['topics'][0]['a'])), 0, 155),
                'body' => '<h1>'.e($s['title']).'</h1>'.$topics
                    .self::links(array_map(fn ($o) => ['/guide/'.$o['id'], $o['title']], array_filter($sections, fn ($o) => $o['id'] !== $s['id'])), $t('أقسام الدليل', 'The guide'), $l),
                'ssr' => ['path' => $path, 'lang' => $l, 'data' => ['sections' => $sections]]];
        }
        if ($path === '/news') {
            $list = PublicNewspaper::list();

            return ['title' => $t('صحف الدوريات: أخبار دوريات المدرب الأسطورة', 'League newspapers: the news of Game Legend Manager leagues'),
                'description' => $t('صحف الدوريات التي فتحها أصحابها للجميع: نتائج كل جولة وأبرز قصصها وفريق الأسبوع ومقالات المدربين.',
                    'The league newspapers their owners opened to everyone: each round\'s results, its big stories, the team of the week and the coaches\' articles.'),
                'noindex' => $list === [],
                'body' => '<h1>'.e($t('صحف الدوريات', 'League newspapers')).'</h1>'
                    .($list ? '<ul>'.implode('', array_map(fn ($n) => '<li><a href="'.self::href('/news/'.$n['id'], $l).'">'.e($n['name']).'</a> · '.e($n['template']).'</li>', $list)).'</ul>'
                        : '<p>'.e($t('لا صحيفة مفتوحة بعد.', 'No newspaper is open yet.')).'</p>'),
                'ssr' => ['path' => $path, 'lang' => $l, 'data' => ['newspapers' => $list]]];
        }
        if (preg_match('#^/news/(\d{1,10})$#', $path, $m)) {
            $league = League::find((int) $m[1]);
            $paper = $league ? PublicNewspaper::show($league) : null;
            if ($paper === null) {
                return null;
            }

            return ['title' => $t("صحيفة {$league->name}", "{$league->name}'s newspaper").$brand,
                'description' => $t("أخبار دوري {$league->name} على {$league->template}: نتائج الجولات وقصصها وفريق الأسبوع ومقالات المدربين.",
                    "The news of {$league->name} on {$league->template}: the rounds' results and stories, the team of the week and the coaches' articles."),
                'body' => '<h1>'.e($t("صحيفة {$league->name}", "{$league->name}'s newspaper")).'</h1>'.self::paper($paper, $t),
                'ssr' => ['path' => $path, 'lang' => $l, 'data' => $paper]];
        }

        return null;
    }

    /** The app's index.html (English or Arabic) with the page's tags in its head and its words in #app. */
    public static function html(string $path, string $l, array $page): string
    {
        $file = public_path($l === 'en' && is_file(public_path('index.en.html')) ? 'index.en.html' : 'index.html');
        $html = is_file($file) ? (string) file_get_contents($file)
            : '<!doctype html><html lang="'.$l.'"><head><meta charset="utf-8"><!-- seo: --><!-- /seo --></head><body><div id="app"></div></body></html>';
        if ($l === 'en' && ! is_file(public_path('index.en.html'))) {
            $html = str_replace('<html lang="ar" dir="rtl">', '<html lang="en" dir="ltr">', $html);
        }
        $head = self::head($path, $l, $page);
        // [audit 4.3] Put in as it is: a league's name with "$1" or "\\0" is text, not a back-reference.
        $html = preg_replace_callback('#<!-- seo:[^>]*-->.*?<!-- /seo -->#s', fn () => $head, $html, 1, $count) ?? $html;
        if ($count === 0) {
            $html = preg_replace('#<title>.*?</title>#s', '', $html, 1) ?? $html;
            $html = str_replace('</head>', $head."\n  </head>", $html);
        }
        // The build leaves #app empty, or with the home page's own words (scripts/seo.mjs writes them into the root
        // index.html): either way they give way to this page's.
        $body = '<div id="app"><main class="seo-static seo-read">'.$page['body'].'</main></div>';
        $html = preg_replace_callback('#<div id="app">(?:<main class="seo-static[^"]*">.*?</main>)?</div>#s', fn () => $body, $html, 1) ?? $html;
        if (! empty($page['ssr'])) {
            $ssr = '<script id="glm-ssr" type="application/json">'.json_encode($page['ssr'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG).'</script>';
            $html = str_contains($html, '</body>') ? str_replace('</body>', $ssr."\n  </body>", $html) : $html.$ssr;
        }
        if ($client = AdSense::client()) {
            $meta = str_contains($html, 'name="google-adsense-account"') ? '' : '<meta name="google-adsense-account" content="'.$client.'" />';
            $script = str_contains($html, 'adsbygoogle.js') ? '' : '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='.$client.'" crossorigin="anonymous"></script>';
            if ($meta !== '' || $script !== '') {
                $html = str_replace('</head>', $meta.$script.'</head>', $html);
            }
        }

        return $html;
    }

    private static function head(string $path, string $l, array $page): string
    {
        $url = self::url($path, $l);
        $tags = [
            '<title>'.e($page['title']).'</title>',
            '<meta name="description" content="'.e($page['description']).'" />',
            '<meta name="robots" content="'.(! empty($page['noindex']) ? 'noindex' : 'index, follow').'" />',
            '<link rel="canonical" href="'.e($url).'" />',
            '<link rel="alternate" hreflang="ar" href="'.e(self::url($path, 'ar')).'" />',
            '<link rel="alternate" hreflang="en" href="'.e(self::url($path, 'en')).'" />',
            '<link rel="alternate" hreflang="x-default" href="'.e(self::url($path, 'ar')).'" />',
            '<meta property="og:type" content="'.($page['type'] ?? 'website').'" />',
            '<meta property="og:site_name" content="Game Legend Manager" />',
            '<meta property="og:title" content="'.e($page['title']).'" />',
            '<meta property="og:description" content="'.e($page['description']).'" />',
            '<meta property="og:url" content="'.e($url).'" />',
            '<meta property="og:image" content="'.e(url('/brand/og-invite.png')).'" />',
            '<meta property="og:locale" content="'.($l === 'ar' ? 'ar_AR' : 'en_GB').'" />',
            '<meta name="twitter:card" content="summary_large_image" />',
        ];
        if (! empty($page['ld'])) {
            $tags[] = '<script type="application/ld+json">'.json_encode($page['ld'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG).'</script>';
        }

        return '<!-- seo: '.e($path).' -->'."\n    ".implode("\n    ", $tags)."\n    ".'<!-- /seo -->';
    }

    /** The newspaper's latest round and its articles, as plain HTML. */
    private static function paper(array $paper, \Closure $t): string
    {
        $out = '';
        if ($e = $paper['edition']) {
            $out .= '<h2>'.e($t("الجولة {$e['round']}", "Round {$e['round']}")).'</h2><ul>'
                .implode('', array_map(fn ($r) => '<li>'.e("{$r['home']} {$r['home_goals']} - {$r['away_goals']} {$r['away']}").'</li>', $e['results'])).'</ul>';
            foreach ($e['stories'] as $s) {
                $out .= '<h2>'.e($s['title']).'</h2>'.($s['text'] !== '' ? '<p>'.e($s['text']).'</p>' : '');
            }
            if ($e['team']) {
                $out .= '<h2>'.e($t('فريق الأسبوع', 'Team of the week')).'</h2><p>'.e(implode('، ', array_map(fn ($p) => "{$p['name']} ({$p['club']})", $e['team']))).'</p>';
            }
        }
        foreach ($paper['articles'] as $a) {
            $out .= '<article><h2>'.e($a['title']).'</h2><p>'.e($t('بقلم ', 'By ').$a['author']).'</p>'
                .implode('', array_map(fn ($p) => '<p>'.e($p).'</p>', array_filter(explode("\n", $a['body'])))).'</article>';
        }

        return $out;
    }

    private static function blocks(array $blocks): string
    {
        $out = '';
        $list = false;
        foreach ($blocks as $b) {
            if ($b['type'] === 'li' && ! $list) {
                $out .= '<ul>';
                $list = true;
            } elseif ($b['type'] !== 'li' && $list) {
                $out .= '</ul>';
                $list = false;
            }
            $out .= match ($b['type']) {
                'h' => '<h2>'.e($b['text']).'</h2>',
                'li' => '<li>'.e($b['text']).'</li>',
                default => '<p>'.e($b['text']).'</p>',
            };
        }

        return $out.($list ? '</ul>' : '');
    }

    /** @param list<array{0: string, 1: string}> $links */
    private static function links(array $links, string $title, string $l): string
    {
        return $links ? '<nav><h2>'.e($title).'</h2><ul>'.implode('', array_map(fn ($x) => '<li><a href="'.self::href($x[0], $l).'">'.e($x[1]).'</a></li>', $links)).'</ul></nav>' : '';
    }

    private static function href(string $path, string $l): string
    {
        return e($l === 'en' ? $path.'?lang=en' : $path);
    }

    public static function url(string $path, string $l): string
    {
        return rtrim((string) config('app.url'), '/').$path.($l === 'en' ? '?lang=en' : '');
    }

    /** The content sitemap: the articles, the guide's sections, the about and contact pages and the open newspapers. */
    public static function sitemap(): string
    {
        $newspapers = PublicNewspaper::list(500);
        $paths = array_merge(['/articles', '/about', '/contact'],
            $newspapers !== [] ? ['/news'] : [],
            array_map(fn ($a) => '/articles/'.$a['slug'], Articles::index('ar')),
            array_map(fn ($s) => '/guide/'.$s['id'], PublicGuide::sections('ar')),
            array_map(fn ($n) => '/news/'.$n['id'], $newspapers));
        $urls = implode("\n", array_map(fn ($p) => '  <url>'."\n".'    <loc>'.e(self::url($p, 'ar')).'</loc>'."\n"
            .'    <xhtml:link rel="alternate" hreflang="ar" href="'.e(self::url($p, 'ar')).'" />'."\n"
            .'    <xhtml:link rel="alternate" hreflang="en" href="'.e(self::url($p, 'en')).'" />'."\n".'  </url>', $paths));

        return '<?xml version="1.0" encoding="UTF-8"?>'."\n".'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'."\n".$urls."\n</urlset>\n";
    }
}
