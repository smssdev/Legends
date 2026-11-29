<?php

namespace App\Jobs;

use App\Messages\Inbox;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Support\Facades\DB;

/**
 * [Sprint 78 3.2] An announcement to every account, on the queue: the admin's request returns at once, however many
 * accounts there are (it wrote one inbox row each inside the request). Accounts in pages of 500; the count sent is
 * kept on the announcement as it goes. Tried once: a retry would send the same message twice to those already done.
 */
class SendAnnouncement implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable;

    public int $tries = 1;

    public int $timeout = 1800;

    public function __construct(public int $announcementId, public array $payload) {}

    public function handle(): void
    {
        $sent = 0;
        DB::table('users')->select('id')->orderBy('id')->chunkById(500, function ($users) use (&$sent) {
            foreach ($users as $u) {
                Inbox::send((int) $u->id, 'announcement', $this->payload);
                $sent++;
            }
            DB::table('announcements')->where('id', $this->announcementId)->update(['sent' => $sent]);
        });
    }
}
