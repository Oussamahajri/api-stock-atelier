<?php

namespace Database\Seeders;

use App\Models\Loan;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class LoanSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $users = User::all();
        $tags = Tag::all();

        $loans = [
            ['item_name' => 'Laptop Dell', 'serial_code' => 'LAP-001', 'quantity' => 2, 'due_days' => 14, 'returned' => false],
            ['item_name' => 'Microscope Olympus', 'serial_code' => 'MIC-002', 'quantity' => 1, 'due_days' => 21, 'returned' => false],
            ['item_name' => 'Soldering Station', 'serial_code' => 'SOL-003', 'quantity' => 3, 'due_days' => 7, 'returned' => true],
            ['item_name' => 'Oscilloscope Rigol', 'serial_code' => 'OSC-004', 'quantity' => 1, 'due_days' => 30, 'returned' => false],
            ['item_name' => 'Cordless Drill Set', 'serial_code' => 'DRI-005', 'quantity' => 4, 'due_days' => 10, 'returned' => true],
            ['item_name' => 'Arduino Starter Kit', 'serial_code' => 'ARD-006', 'quantity' => 5, 'due_days' => 18, 'returned' => false],
            ['item_name' => 'Digital Multimeter', 'serial_code' => 'MUL-007', 'quantity' => 2, 'due_days' => 12, 'returned' => false],
            ['item_name' => '3D Printer Filament', 'serial_code' => 'FIL-008', 'quantity' => 6, 'due_days' => 25, 'returned' => true],
            ['item_name' => 'Safety Goggles', 'serial_code' => 'SAF-009', 'quantity' => 8, 'due_days' => 5, 'returned' => false],
            ['item_name' => 'Logic Analyzer', 'serial_code' => 'LOG-010', 'quantity' => 1, 'due_days' => 40, 'returned' => false],
        ];

        foreach ($loans as $index => $attributes) {
            $loan = Loan::firstOrCreate(
                ['serial_code' => $attributes['serial_code']],
                [
                    'user_id' => $users[$index % $users->count()]->id,
                    'item_name' => $attributes['item_name'],
                    'quantity' => $attributes['quantity'],
                    'due_date' => now()->addDays($attributes['due_days'])->toDateString(),
                    'is_returned' => $attributes['returned'],
                ],
            );

            $tagCount = fake()->numberBetween(1, min(3, $tags->count()));
            $loan->tags()->sync($tags->random($tagCount)->pluck('id'));
        }
    }
}
