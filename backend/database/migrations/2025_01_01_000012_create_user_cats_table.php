<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_cats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                  ->constrained()
                  ->cascadeOnDelete();
            $table->foreignId('cat_id')
                  ->constrained('cats')
                  ->restrictOnDelete()
                  ->comment('Referensi ke template pada tabel cats');
            $table->string('cat_name');
            $table->string('original_photo_path')->nullable()->comment('Path foto referensi asli di storage');
            $table->string('thumbnail_path')->nullable()->comment('Path thumbnail hasil crop di storage');
            $table->string('texture_path')->nullable()->comment('Path tekstur hasil kustomisasi di storage');
            $table->json('fur_color')->nullable()->comment('Warna bulu dominan, misal: {"primary":"#f5a623","secondary":"#ffffff"}');
            $table->string('fur_pattern', 50)->nullable()->comment('Misal: solid, tabby, calico, tuxedo');
            $table->string('eye_color', 50)->nullable()->comment('Misal: yellow, blue, green, heterochromia');
            $table->json('customization_data')->nullable()->comment('Opsi kustomisasi tambahan tervalidasi (aksesori, dll)');
            $table->boolean('is_active')->default(false);
            $table->timestamps();

            $table->index(['user_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_cats');
    }
};
