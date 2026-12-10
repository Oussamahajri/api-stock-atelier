<?php

namespace Database\Factories;

use App\Models\Material;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Material>
 */
class MaterialFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->randomElement(['Laptop Dell', 'Microscope Olympus', 'Soldering Station', 'Oscilloscope Rigol', 'Digital Multimeter']),
            'serial_code' => 'MAT-'.fake()->unique()->numerify('######'),
            'stock' => fake()->numberBetween(1, 20),
        ];
    }

    /**
     * Indicate that the material has no available stock.
     */
    public function outOfStock(): static
    {
        return $this->state(fn (array $attributes): array => [
            'stock' => 0,
        ]);
    }
}
