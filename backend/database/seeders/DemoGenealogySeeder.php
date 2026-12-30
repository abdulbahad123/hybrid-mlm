<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoGenealogySeeder extends Seeder
{
    public function run(): void
    {
        $root = User::where('email', 'user@gmail.com')->first()
            ?? User::where('role', 'user')->orderBy('id')->first();

        if (!$root) {
            $this->command?->warn('Demo user not found. Run DatabaseSeeder first.');
            return;
        }

        $passwordHash = Hash::make('User@1234');
        $packages = [50, 150, 500, 1500];
        $createdIds = [];

        // BFS queue for 3-wide matrix placement under $root
        $matrixQueue = [$root->id];
        $matrixSlotCount = [$root->id => User::where('matrix_parent_id', $root->id)->count()];

        // Build 85 downline users across 4 generation levels:
        // L1: 1..4 (4), L2: 5..20 (16), L3: 21..52 (32), L4: 53..85 (33)
        for ($i = 1; $i <= 85; $i++) {
            if ($i <= 4) {
                $sponsorId = $root->id;
            } elseif ($i <= 20) {
                $parentIdx = (int) ceil(($i - 4) / 4); // 1..4
                $sponsorId = $createdIds[$parentIdx] ?? $root->id;
            } elseif ($i <= 52) {
                $parentIdx = 4 + (int) ceil(($i - 20) / 2); // 5..20
                $sponsorId = $createdIds[$parentIdx] ?? $root->id;
            } else {
                $parentIdx = 20 + (($i - 53) % 32) + 1; // 21..52
                $sponsorId = $createdIds[$parentIdx] ?? $root->id;
            }

            // Pick next available matrix parent (max 3 children per node)
            while (!empty($matrixQueue) && ($matrixSlotCount[$matrixQueue[0]] ?? 0) >= 3) {
                array_shift($matrixQueue);
            }
            $matrixParentId = $matrixQueue[0] ?? $root->id;
            $matrixPos = ($matrixSlotCount[$matrixParentId] ?? 0) + 1;
            $matrixSlotCount[$matrixParentId] = $matrixPos;

            $isActive = ($i % 8 !== 0);
            $pkgVal = $isActive ? $packages[$i % count($packages)] : 0;

            $user = User::updateOrCreate(
                ['email' => "demouser{$i}@gmail.com"],
                [
                    'uid' => (string) (3001000 + $i),
                    'username' => "demouser{$i}",
                    'first_name' => 'Demo',
                    'last_name' => "User {$i}",
                    'mobile' => '+91 97' . str_pad((string) (10000000 + $i), 8, '0', STR_PAD_LEFT),
                    'password' => $passwordHash,
                    'role' => 'user',
                    'sponsor_id' => $sponsorId,
                    'matrix_parent_id' => $matrixParentId,
                    'matrix_position' => $matrixPos,
                    'status' => $isActive ? 'Active' : 'Inactive',
                    'package_value' => $pkgVal,
                    'main_wallet' => $isActive ? round($pkgVal * 0.12, 2) : 0,
                    'fund_wallet' => $isActive ? 50.00 : 0,
                    'capping_limit' => $pkgVal * 3,
                    'activated_at' => $isActive ? now()->subDays(90 - $i) : null,
                ]
            );

            $createdIds[$i] = $user->id;
            $matrixQueue[] = $user->id;
            $matrixSlotCount[$user->id] = 0;
        }

        $this->command?->info("Seeded 85 downline users (demouser1..demouser85) under {$root->email}.");
    }
}
