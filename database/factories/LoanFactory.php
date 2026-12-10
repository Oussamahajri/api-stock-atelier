<?php

namespace Database\Factories;

use App\Models\Loan;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Loan>
 */
class LoanFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'item_name' => fake()->randomElement([
                'Laptop Dell',
                'Soldering Station',
                'Oscilloscope',
                'Drill Set',
                'Microscope',
                'Arduino Kit',
                '3D Printer Filament',
                'Safety Goggles',
            ]),
            'serial_code' => 'SER-'.fake()->unique()->numerify('######'),
            'quantity' => fake()->numberBetween(1, 10),
            'due_date' => fake()->dateTimeBetween('now', '+3 months')->format('Y-m-d'),
            'is_returned' => fake()->boolean(25),
        ];
    }

    /**
     * Indicate that the loan has been returned.
     */
    public function returned(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_returned' => true,
        ]);
    }

    /**
     * Indicate that the loan is still active.
     */
    public function active(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_returned' => false,
        ]);
    }
}
