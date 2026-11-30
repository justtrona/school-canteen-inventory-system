<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stock_movements', function (Blueprint $table) {
            $table->decimal('unit_cost', 18, 6)
                ->nullable()
                ->after('quantity_after');

            $table->decimal('total_cost', 18, 2)
                ->nullable()
                ->after('unit_cost');

            $table->decimal('average_cost_before', 18, 6)
                ->nullable()
                ->after('total_cost');

            $table->decimal('average_cost_after', 18, 6)
                ->nullable()
                ->after('average_cost_before');
        });
    }

    public function down(): void
    {
        Schema::table('stock_movements', function (Blueprint $table) {
            $table->dropColumn([
                'unit_cost',
                'total_cost',
                'average_cost_before',
                'average_cost_after',
            ]);
        });
    }
};