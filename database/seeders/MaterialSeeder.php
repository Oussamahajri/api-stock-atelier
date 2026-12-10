<?php

namespace Database\Seeders;

use App\Models\Material;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class MaterialSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $materials = [
            ['name' => 'Laptop Dell', 'serial_code' => 'LAP-001', 'stock' => 4],
            ['name' => 'Microscope Olympus', 'serial_code' => 'MIC-002', 'stock' => 2],
            ['name' => 'Soldering Station', 'serial_code' => 'SOL-003', 'stock' => 6],
            ['name' => 'Oscilloscope Rigol', 'serial_code' => 'OSC-004', 'stock' => 3],
            ['name' => 'Arduino Starter Kit', 'serial_code' => 'ARD-006', 'stock' => 10],
        ];

        foreach ($materials as $material) {
            Material::firstOrCreate(
                ['serial_code' => $material['serial_code']],
                $material,
            );
        }
    }
}
