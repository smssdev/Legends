<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** [Sprint 80 audit 1.1] Signing an account out of every browser raises this; a session from before it is let go. */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'session_epoch')) {
            Schema::table('users', fn (Blueprint $t) => $t->unsignedInteger('session_epoch')->default(0));
        }
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn('session_epoch'));
    }
};
