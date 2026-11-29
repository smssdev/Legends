<?php

namespace App\Content;

/**
 * [Sprint 76 W2] The site's articles (Google AdSense asks for real reading before ads: «محتوى منخفض القيمة»): original
 * pieces on coaching and on the game's own mechanics, in Arabic and English, one JSON file each in
 * resources/articles (a new article is a new file). Read by the API (/articles) for the web's pages and by the
 * server's own HTML (PublicPages) for the crawlers.
 *
 * A file: slug, date (Y-m-d), topic (a guide section's id), title, summary and body in both languages; the body is a
 * list of paragraphs, a line starting "## " a heading and "- " a list item.
 */
class Articles
{
    /** @var array<string, array>|null */
    private static ?array $all = null;

    /** Every article, newest first. */
    public static function raw(): array
    {
        if (self::$all === null) {
            $list = [];
            foreach (glob(resource_path('articles/*.json')) ?: [] as $file) {
                $a = json_decode((string) file_get_contents($file), true, 32, JSON_THROW_ON_ERROR);
                $list[$a['slug']] = $a;
            }
            uasort($list, fn ($a, $b) => strcmp($b['date'], $a['date']) ?: strcmp($a['slug'], $b['slug']));
            self::$all = $list;
        }

        return self::$all;
    }

    /** The list: each one's card, in a language. */
    public static function index(string $l): array
    {
        return array_values(array_map(fn ($a) => self::card($a, $l), self::raw()));
    }

    /** One article with its body in blocks and three others of the same topic first; null when there is none. */
    public static function find(string $slug, string $l): ?array
    {
        $a = self::raw()[$slug] ?? null;
        if ($a === null) {
            return null;
        }
        $others = array_filter(self::raw(), fn ($o) => $o['slug'] !== $slug);
        uasort($others, fn ($x, $y) => (int) ($y['topic'] === $a['topic']) <=> (int) ($x['topic'] === $a['topic']));

        return self::card($a, $l) + ['body' => self::blocks($a['body'][$l]),
            'related' => array_values(array_map(fn ($o) => self::card($o, $l), array_slice($others, 0, 3)))];
    }

    /** @return list<array{type: string, text: string}> */
    public static function blocks(array $lines): array
    {
        return array_map(fn (string $line) => match (true) {
            str_starts_with($line, '## ') => ['type' => 'h', 'text' => substr($line, 3)],
            str_starts_with($line, '- ') => ['type' => 'li', 'text' => substr($line, 2)],
            default => ['type' => 'p', 'text' => $line],
        }, $lines);
    }

    /** The words of an article in a language (for the reading time and the tests). */
    public static function words(array $a, string $l): int
    {
        return count(preg_split('/\s+/u', trim(implode(' ', $a['body'][$l])), -1, PREG_SPLIT_NO_EMPTY));
    }

    private static function card(array $a, string $l): array
    {
        return ['slug' => $a['slug'], 'date' => $a['date'], 'topic' => $a['topic'], 'title' => $a['title'][$l], 'summary' => $a['summary'][$l],
            'minutes' => max(1, intdiv(self::words($a, $l) + 199, 200))];
    }
}
