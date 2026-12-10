<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('loans', function (Blueprint $table): void {
            $table->foreignId('material_id')->nullable()->after('user_id')->constrained()->nullOnDelete();
            $table->string('status')->default('borrowed')->after('is_returned');
            $table->timestamp('approved_at')->nullable()->after('status');
            $table->timestamp('borrowed_at')->nullable()->after('approved_at');
            $table->timestamp('returned_at')->nullable()->after('borrowed_at');
            $table->timestamp('rejected_at')->nullable()->after('returned_at');
            $table->date('due_date')->nullable()->change();
            $table->string('serial_code')->nullable()->change();
            $table->dropUnique('loans_serial_code_unique');
            $table->index(['user_id', 'status']);
        });

        DB::table('loans')->where('is_returned', true)->update([
            'status' => 'returned',
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('loans', function (Blueprint $table): void {
            $table->dropForeign(['material_id']);
            $table->dropIndex(['user_id', 'status']);
            $table->dropColumn([
                'material_id',
                'status',
                'approved_at',
                'borrowed_at',
                'returned_at',
                'rejected_at',
            ]);
            $table->date('due_date')->nullable(false)->change();
            $table->string('serial_code')->nullable(false)->change();
            $table->unique('serial_code');
        });
    }
};
