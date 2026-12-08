<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** [audit 2.1] A haggle's last offer by its key: sent twice (a slow network), it counts once. */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('bot_negotiations', 'last_key')) {
            Schema::table('bot_negotiations', fn (Blueprint $t) => $t->string('last_key', 120)->nullable());
        }
    }

    public function down(): void
    {
        Schema::table('bot_negotiations', fn (Blueprint $t) => $t->dropColumn('last_key'));
    }
};
