<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * [Sprint 76 B1] The league's newspaper open to everyone, the owner's choice (off by default): its rounds and the
 * articles the owner published, on /news for visitors and search engines. Off again, it is gone from the site.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('leagues', function (Blueprint $t) {
            $t->boolean('newspaper_public')->default(false);
            $t->timestamp('newspaper_public_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('leagues', function (Blueprint $t) {
            $t->dropColumn(['newspaper_public', 'newspaper_public_at']);
        });
    }
};
