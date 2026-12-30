<?php

namespace Database\Seeders;

use App\Models\AutopoolEntry;
use App\Models\CryptoWallet;
use App\Models\Deposit;
use App\Models\IncomeLog;
use App\Models\Investment;
use App\Models\Package;
use App\Models\SupportTicket;
use App\Models\SystemSetting;
use App\Models\TicketMessage;
use App\Models\User;
use App\Models\Withdrawal;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            'withdrawal_fee_percent' => '5',
            'min_withdrawal_usdt' => '10',
            'sandbox_auto_settle' => '1',
            'crypto_mode' => 'sandbox',
            'bsc_rpc_url' => 'https://bsc-dataseed.binance.org/',
            'bsc_chain_id' => '0x38',
            'usdt_contract_address' => '0x55d398326f99059fF775485246999027B3197955',
            'company_usdt_address' => '0x4F8a91D3bC22E7812A0019c5D8eB77f10009A312',
            'company_btc_address' => 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
        ];
        foreach ($settings as $k => $v) {
            SystemSetting::setValue($k, $v);
        }

        $packages = [
            ['name' => 'Starter Matrix', 'amount' => 50, 'direct_bonus_percent' => 15, 'level_bonus_percent' => 5, 'autopool_reward' => 25, 'rebirth_reward' => 10, 'capping_multiplier' => 3],
            ['name' => 'Silver AutoPool', 'amount' => 150, 'direct_bonus_percent' => 15, 'level_bonus_percent' => 6, 'autopool_reward' => 75, 'rebirth_reward' => 25, 'capping_multiplier' => 3],
            ['name' => 'Gold Rebirth', 'amount' => 500, 'direct_bonus_percent' => 18, 'level_bonus_percent' => 7, 'autopool_reward' => 250, 'rebirth_reward' => 75, 'capping_multiplier' => 3],
            ['name' => 'Diamond Hybrid', 'amount' => 1500, 'direct_bonus_percent' => 20, 'level_bonus_percent' => 8, 'autopool_reward' => 750, 'rebirth_reward' => 150, 'capping_multiplier' => 3],
        ];
        foreach ($packages as $pkg) {
            Package::updateOrCreate(['name' => $pkg['name']], $pkg);
        }

        $admin = User::updateOrCreate(['email' => 'admin@hybridmlm.com'], [
            'uid' => '1000001',
            'username' => 'admin',
            'first_name' => 'Matrix',
            'last_name' => 'Admin',
            'mobile' => '+91 9999999999',
            'password' => Hash::make('Admin@1234'),
            'role' => 'admin',
            'wallet_address' => '0x4F8a91D3bC22E7812A0019c5D8eB77f10009A312',
            'status' => 'Active',
            'activated_at' => now()->subMonths(6),
        ]);

        $demo = User::updateOrCreate(['email' => 'user@gmail.com'], [
            'uid' => 'user1234567',
            'username' => 'user1234567',
            'first_name' => 'Vijaya',
            'last_name' => 'pandian j',
            'mobile' => '+91 9876543210',
            'password' => Hash::make('User@1234'),
            'role' => 'user',
            'wallet_address' => '0x9CB001f22E5FadCEC82FDE5fAfC77f34F5641018',
            'status' => 'Active',
            'package_value' => 1500.00,
            'main_wallet' => 9822.25,
            'fund_wallet' => 5000.00,
            'direct_income' => 6600.00,
            'level_income' => 3175.00,
            'rebirth_income' => 47.25,
            'autopool_income' => 0.00,
            'capping_limit' => 4500.00,
            'capping_earned' => 1500.00,
            'activated_at' => '2025-06-11 10:00:00',
            'created_at' => '2025-06-11 10:00:00',
        ]);

        CryptoWallet::updateOrCreate(['address' => '0x9CB001f22E5FadCEC82FDE5fAfC77f34F5641018'], [
            'user_id' => $demo->id,
            'label' => 'BEP20 Test Wallet #1',
            'network' => 'BNB Smart Chain (BEP20)',
            'usdt_balance' => 5000.00,
            'bnb_balance' => 1.50,
            'is_connected' => true,
            'is_sandbox' => true,
        ]);

        // Matrix & Direct Team
        $m1 = User::updateOrCreate(['email' => 'arjun@hybrid.com'], [
            'uid' => 'user20001', 'username' => 'arjun_m', 'first_name' => 'Arjun', 'last_name' => 'M',
            'password' => Hash::make('User@1234'), 'sponsor_id' => $demo->id, 'matrix_parent_id' => $demo->id,
            'matrix_position' => 1, 'status' => 'Active', 'package_value' => 500.00, 'activated_at' => now()->subDays(20),
        ]);
        $m2 = User::updateOrCreate(['email' => 'priya@hybrid.com'], [
            'uid' => 'user20002', 'username' => 'priya_k', 'first_name' => 'Priya', 'last_name' => 'K',
            'password' => Hash::make('User@1234'), 'sponsor_id' => $demo->id, 'matrix_parent_id' => $demo->id,
            'matrix_position' => 2, 'status' => 'Active', 'package_value' => 500.00, 'activated_at' => now()->subDays(18),
        ]);
        $m3 = User::updateOrCreate(['email' => 'karthik@hybrid.com'], [
            'uid' => 'user20003', 'username' => 'karthik_r', 'first_name' => 'Karthik', 'last_name' => 'R',
            'password' => Hash::make('User@1234'), 'sponsor_id' => $m1->id, 'matrix_parent_id' => $m1->id,
            'matrix_position' => 1, 'status' => 'Active', 'package_value' => 150.00, 'activated_at' => now()->subDays(10),
        ]);
        $m4 = User::updateOrCreate(['email' => 'divya@hybrid.com'], [
            'uid' => 'user20004', 'username' => 'divya_s', 'first_name' => 'Divya', 'last_name' => 'S',
            'password' => Hash::make('User@1234'), 'sponsor_id' => $m1->id, 'matrix_parent_id' => $m1->id,
            'matrix_position' => 2, 'status' => 'Active', 'package_value' => 150.00, 'activated_at' => now()->subDays(8),
        ]);
        User::updateOrCreate(['email' => 'suresh@hybrid.com'], [
            'uid' => 'user20005', 'username' => 'suresh_v', 'first_name' => 'Suresh', 'last_name' => 'V',
            'password' => Hash::make('User@1234'), 'sponsor_id' => $m2->id, 'matrix_parent_id' => $m2->id,
            'matrix_position' => 1, 'status' => 'Inactive', 'package_value' => 0.00,
        ]);

        // Global AutoPool Matrix Entries (2xN)
        if (AutopoolEntry::count() === 0) {
            $rootPool = AutopoolEntry::create([
                'user_id' => $demo->id, 'pool_level' => 1, 'pool_name' => 'Pool 1 (2x3 Global AutoPool)',
                'parent_entry_id' => null, 'slot_position' => 1, 'earned_amount' => 47.25, 'status' => 'Active',
            ]);
            $p1 = AutopoolEntry::create([
                'user_id' => $m1->id, 'pool_level' => 1, 'pool_name' => 'Pool 1 (2x3 Global AutoPool)',
                'parent_entry_id' => $rootPool->id, 'slot_position' => 1, 'earned_amount' => 25.00, 'status' => 'Active',
            ]);
            $p2 = AutopoolEntry::create([
                'user_id' => $m2->id, 'pool_level' => 1, 'pool_name' => 'Pool 1 (2x3 Global AutoPool)',
                'parent_entry_id' => $rootPool->id, 'slot_position' => 2, 'earned_amount' => 25.00, 'status' => 'Active',
            ]);
            AutopoolEntry::create([
                'user_id' => $m3->id, 'pool_level' => 1, 'pool_name' => 'Pool 1 (2x3 Global AutoPool)',
                'parent_entry_id' => $p1->id, 'slot_position' => 1, 'status' => 'Active',
            ]);
            AutopoolEntry::create([
                'user_id' => $m4->id, 'pool_level' => 1, 'pool_name' => 'Pool 1 (2x3 Global AutoPool)',
                'parent_entry_id' => $p1->id, 'slot_position' => 2, 'status' => 'Active',
            ]);
            AutopoolEntry::create([
                'user_id' => $demo->id, 'pool_level' => 1, 'pool_name' => 'Pool 1 (2x3 Global AutoPool)',
                'parent_entry_id' => $p2->id, 'slot_position' => 1, 'is_rebirth' => true, 'status' => 'Active',
            ]);
        }

        if (IncomeLog::count() === 0) {
            IncomeLog::create(['user_id' => $demo->id, 'source_user_id' => $m1->id, 'type' => 'direct', 'amount' => 6600.00, 'remark' => 'Direct Sponsor Commission', 'created_at' => now()->subDays(12)]);
            IncomeLog::create(['user_id' => $demo->id, 'source_user_id' => $m3->id, 'type' => 'level', 'amount' => 3175.00, 'remark' => 'Level 2 Matrix Income', 'created_at' => now()->subDays(8)]);
            IncomeLog::create(['user_id' => $demo->id, 'type' => 'rebirth', 'amount' => 47.25, 'remark' => 'AutoPool Rebirth Bonus (Pool 1)', 'created_at' => now()->subDays(3)]);
        }

        if (Investment::count() === 0) {
            Investment::create(['buyer_id' => $demo->id, 'beneficiary_id' => $demo->id, 'package_id' => 4, 'package_name' => 'Diamond Hybrid', 'amount' => 1500.00, 'status' => 'Active', 'created_at' => '2025-06-11 10:05:00']);
        }

        if (Deposit::count() === 0) {
            Deposit::create(['user_id' => $demo->id, 'type' => 'web3_usdt', 'payment_method' => 'USDT_BEP20', 'amount_usdt' => 1500.00, 'tx_hash' => '0x77a1b2c3d4e5f60011223344556677889900aabbccddeeff1122334455667788', 'wallet_address' => '0x9CB001f22E5FadCEC82FDE5fAfC77f34F5641018', 'status' => 'Completed', 'created_at' => now()->subDays(15)]);
        }

        if (Withdrawal::count() === 0) {
            Withdrawal::create(['user_id' => $demo->id, 'amount_usdt' => 250.00, 'fee_usdt' => 12.50, 'net_usdt' => 237.50, 'destination_address' => '0x9CB001f22E5FadCEC82FDE5fAfC77f34F5641018', 'network' => 'BNB Smart Chain (BEP20)', 'tx_hash' => '0x99887766554433221100ffeeddccbbaa99887766554433221100ffeeddccbbaa', 'is_test_payout' => true, 'status' => 'Completed', 'reviewed_by' => $admin->id, 'reviewed_at' => now()->subDays(4)]);
        }

        if (SupportTicket::count() === 0) {
            $t = SupportTicket::create([
                'user_id' => $demo->id, 'ticket_number' => 'TKT-40121', 'name' => 'Vijaya pandian j',
                'email' => 'user@gmail.com', 'subject' => 'AutoPool Matrix Placement Check',
                'description' => 'Checking my Pool 1 rebirth placement and direct income.', 'status' => 'Open',
            ]);
            TicketMessage::create(['ticket_id' => $t->id, 'sender_id' => $demo->id, 'sender_role' => 'user', 'message' => 'Checking my Pool 1 rebirth placement and direct income.']);
        }

        $this->call(DemoGenealogySeeder::class);
    }
}
