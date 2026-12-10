<?php

namespace Database\Factories;

use App\Models\Material;
use App\Models\StockMovement;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StockMovement>
 */
class StockMovementFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'material_id' => Material::factory(),
            'user_id' => null,
            'loan_id' => null,
            'direction' => 'in',
            'quantity' => fake()->numberBetween(1, 5),
            'reason' => 'adjustment',
        ];
    }
}
