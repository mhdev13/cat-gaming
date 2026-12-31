<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('game_matches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                  ->constrained()
                  ->cascadeOnDelete();
            $table->enum('difficulty', ['easy', 'normal', 'hard']);
            $table->enum('status', ['started', 'completed', 'abandoned'])->default('started');
            $table->timestamp('started_at');
            $table->timestamp('ended_at')->nullable();
            $table->unsignedSmallInteger('duration_seconds')->nullable();
            $table->unsignedInteger('player_score')->nullable();
            $table->decimal('player_progress', 5, 2)->nullable()->comment('Persentase progres makan 0.00-100.00');
            $table->unsignedTinyInteger('player_rank')->nullable()->comment('Peringkat akhir 1-4');
            $table->timestamps();

            $table->index(['user_id', 'status']);
            $table->index(['user_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('game_matches');
    }
};
