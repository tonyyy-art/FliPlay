<?php

namespace Database\Seeders;


use App\Models\User;
use Illuminate\Database\Seeder;

class CreatorSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'creator123@gmail.com'],
            [
                'name' => 'FlipPlay Creator',
                'password' => 'password123',
                'role' => 'creator',
            ]
        );
    }
}
