<?php

namespace App\Content;

/**
 * [Sprint 76 W3] «من نحن» and «تواصل معنا»: who makes the game and how to reach us, the two pages Google AdSense looks
 * for on every site it reviews. One JSON each in resources/pages (title, summary, body as in Articles); the contact
 * page adds the channels set on the server (game.support, game.contact_email).
 */
class SitePages
{
    public const NAMES = ['about', 'contact'];

    public static function find(string $name, string $l): ?array
    {
        if (! in_array($name, self::NAMES, true)) {
            return null;
        }
        $p = json_decode((string) file_get_contents(resource_path("pages/{$name}.json")), true, 32, JSON_THROW_ON_ERROR);
        $page = ['name' => $name, 'title' => $p['title'][$l], 'summary' => $p['summary'][$l], 'body' => Articles::blocks($p['body'][$l])];
        if ($name === 'contact') {
            $page['channels'] = self::channels();
        }

        return $page;
    }

    /** @return list<array{kind: string, value: string, url: string}> */
    public static function channels(): array
    {
        $out = [];
        if ($email = trim((string) config('game.contact_email'))) {
            $out[] = ['kind' => 'email', 'value' => $email, 'url' => 'mailto:'.$email];
        }
        if ($wa = preg_replace('/\D/', '', (string) config('game.support.whatsapp'))) {
            $out[] = ['kind' => 'whatsapp', 'value' => '+'.$wa, 'url' => 'https://wa.me/'.$wa];
        }
        if ($tg = ltrim(trim((string) config('game.support.telegram')), '@')) {
            $out[] = ['kind' => 'telegram', 'value' => '@'.$tg, 'url' => 'https://t.me/'.$tg];
        }

        return $out;
    }
}
