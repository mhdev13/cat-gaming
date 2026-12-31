<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('game_match_opponents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('game_match_id')
                  ->constrained('game_matches')
                  ->cascadeOnDelete();
            $table->string('bot_key', 50)->comment('Identifier bot, misal: bot_easy_1');
            $table->string('bot_name', 100)->comment('Nama tampilan bot, misal: Whiskers');
            $table->enum('difficulty', ['easy', 'normal', 'hard']);
            $table->unsignedInteger('final_score')->default(0);
            $table->decimal('food_progress', 5, 2)->default(0)->comment('Persentase progres makan 0.00-100.00');
            $table->unsignedTinyInteger('final_rank')->comment('Peringkat akhir 1-4');
            $table->json('performance_data')->nullable()->comment('Opsional: breakdown timing, miss count, dll');
            $table->timestamps();

            $table->index('game_match_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('game_match_opponents');
    }
};
