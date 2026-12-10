<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $users = [
            [
                'name' => 'Student One',
                'first_name' => 'Student',
                'last_name' => 'One',
                'class' => '10A',
                'email' => 'student1@example.com',
                'is_admin' => false,
            ],
            [
                'name' => 'Student Two',
                'first_name' => 'Student',
                'last_name' => 'Two',
                'class' => '10B',
                'email' => 'student2@example.com',
                'is_admin' => false,
            ],
            [
                'name' => 'Lab Technician',
                'first_name' => 'Lab',
                'last_name' => 'Technician',
                'class' => 'Staff',
                'email' => 'technician@example.com',
                'is_admin' => true,
            ],
        ];

        foreach ($users as $user) {
            $record = User::firstOrCreate(
                ['email' => $user['email']],
                [
                    'name' => $user['name'],
                    'password' => Hash::make('password'),
                    'email_verified_at' => now(),
                ],
            );

            $record->update([
                'name' => $user['name'],
                'first_name' => $user['first_name'],
                'last_name' => $user['last_name'],
                'class' => $user['class'],
                'is_admin' => $user['is_admin'],
            ]);
        }
    }
}
