<?php

namespace App\Console\Commands;

use App\Messages\Inbox;
use Illuminate\Console\Command;

/** [Sprint 80 M1] Delete the inbox's messages older than game.inbox.keep_days (daily). */
class MessagesPrune extends Command
{
    protected $signature = 'messages:prune';

    protected $description = 'Delete the inbox messages older than game.inbox.keep_days';

    public function handle(): int
    {
        $this->info('Inbox: '.Inbox::prune().' old messages deleted.');

        return self::SUCCESS;
    }
}
