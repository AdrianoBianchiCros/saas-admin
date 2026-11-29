<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Avisos de vencimento já enviados: o mesmo aviso (cliente, vencimento e dia) não sai duas vezes.
        Schema::create('avisos_vencimento', function (Blueprint $table) {
            $table->id();
            $table->string('produto', 50);
            $table->unsignedBigInteger('cliente_id');
            $table->date('vence_em');
            $table->smallInteger('dias');
            $table->string('email');
            $table->timestamp('created_at')->nullable();

            $table->unique(['produto', 'cliente_id', 'vence_em', 'dias']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('avisos_vencimento');
    }
};
