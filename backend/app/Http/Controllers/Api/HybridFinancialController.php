<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AutopoolEntry;
use App\Models\CryptoWallet;
use App\Models\Deposit;
use App\Models\IncomeLog;
use App\Models\Investment;
use App\Models\Package;
use App\Models\SystemSetting;
use App\Models\Transfer;
use App\Models\User;
use App\Models\Withdrawal;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class HybridFinancialController extends Controller
{
    private function placeInAutopool(User $user, Package $package, bool $isRebirth = false): AutopoolEntry
    {
        $poolLevel = match (true) {
            (float) $package->amount >= 1500 => 4,
            (float) $package->amount >= 500 => 3,
            (float) $package->amount >= 150 => 2,
            default => 1,
        };
        $poolName = "Pool {$poolLevel} ({$package->name} 2xN AutoPool)";

        // BFS to find earliest entry in this poolLevel with < 2 children
        $root = AutopoolEntry::where('pool_level', $poolLevel)->orderBy('id')->first();
        if (!$root) {
            return AutopoolEntry::create([
                'user_id' => $user->id,
                'pool_level' => $poolLevel,
                'pool_name' => $poolName,
                'parent_entry_id' => null,
                'slot_position' => 1,
                'is_rebirth' => $isRebirth,
                'status' => 'Active',
            ]);
        }

        $queue = [$root->id];
        $parentEntryId = $root->id;
        $slotPos = 1;

        while (!empty($queue)) {
            $currId = array_shift($queue);
            $children = AutopoolEntry::where('parent_entry_id', $currId)->orderBy('slot_position')->get();
            if ($children->count() < 2) {
                $parentEntryId = $currId;
                $slotPos = $children->count() + 1;
                break;
            }
            foreach ($children as $c) {
                $queue[] = $c->id;
            }
        }

        $entry = AutopoolEntry::create([
            'user_id' => $user->id,
            'pool_level' => $poolLevel,
            'pool_name' => $poolName,
            'parent_entry_id' => $parentEntryId,
            'slot_position' => $slotPos,
            'is_rebirth' => $isRebirth,
            'status' => 'Active',
        ]);

        // Credit AutoPool / Rebirth reward to parent entry owner
        $parentEntry = AutopoolEntry::find($parentEntryId);
        if ($parentEntry) {
            $parentOwner = User::where('id', $parentEntry->user_id)->lockForUpdate()->first();
            if ($parentOwner && $parentOwner->status === 'Active') {
                $reward = (float) $package->autopool_reward;
                $parentOwner->increment('autopool_income', $reward);
                $parentOwner->increment('main_wallet', $reward);
                $parentEntry->increment('earned_amount', $reward);

                IncomeLog::create([
                    'user_id' => $parentOwner->id,
                    'source_user_id' => $user->id,
                    'type' => 'autopool',
                    'amount' => $reward,
                    'remark' => "AutoPool Slot #{$slotPos} Reward ({$poolName})",
                ]);

                // If both slots (1 & 2) filled -> Cycle Complete -> Rebirth Income + Re-entry!
                if ($slotPos === 2 && !$isRebirth) {
                    $parentEntry->update(['status' => 'Cycled']);
                    $rebirthAmt = (float) $package->rebirth_reward;
                    $parentOwner->increment('rebirth_income', $rebirthAmt);
                    $parentOwner->increment('main_wallet', $rebirthAmt);

                    IncomeLog::create([
                        'user_id' => $parentOwner->id,
                        'source_user_id' => $user->id,
                        'type' => 'rebirth',
                        'amount' => $rebirthAmt,
                        'remark' => "Rebirth Cycle Bonus ({$poolName})",
                    ]);

                    $this->placeInAutopool($parentOwner, $package, true);
                }
            }
        }

        return $entry;
    }

    public function addFundHistory(Request $request)
    {
        return response()->json([
            'deposits' => Deposit::where('user_id', $request->user()->id)->orderByDesc('created_at')->get(),
        ]);
    }

    public function transferFund(Request $request)
    {
        $validated = $request->validate([
            'recipient_username' => ['required', 'string', 'max:50'],
            'amount' => ['required', 'numeric', 'min:1', 'max:1000000'],
            'remark' => ['nullable', 'string', 'max:200'],
        ]);
        $amount = round((float) $validated['amount'], 2);

        $transfer = DB::transaction(function () use ($request, $validated, $amount) {
            $sender = User::where('id', $request->user()->id)->lockForUpdate()->first();
            $recipient = User::where('username', $validated['recipient_username'])
                ->orWhere('uid', $validated['recipient_username'])->lockForUpdate()->first();

            if (!$recipient) abort(422, 'Recipient not found.');
            if ($recipient->id === $sender->id) abort(422, 'Use Fund Convert for own wallet.');
            if ((float) $sender->fund_wallet < $amount) abort(422, 'Insufficient Fund Wallet balance.');

            $sender->decrement('fund_wallet', $amount);
            $recipient->increment('main_wallet', $amount);

            return Transfer::create([
                'from_user_id' => $sender->id,
                'to_user_id' => $recipient->id,
                'type' => 'p2p_transfer',
                'amount' => $amount,
                'fee' => 0,
                'status' => 'Completed',
                'remark' => $validated['remark'] ?? "P2P transfer to {$recipient->username}",
            ]);
        });

        return response()->json(['message' => "{$amount} USDT transferred!", 'transfer' => $transfer]);
    }

    public function transferHistory(Request $request)
    {
        $uid = $request->user()->id;
        return response()->json([
            'transfers' => Transfer::where('type', 'p2p_transfer')
                ->where(fn ($q) => $q->where('from_user_id', $uid)->orWhere('to_user_id', $uid))
                ->with(['fromUser:id,uid,username', 'toUser:id,uid,username'])
                ->orderByDesc('created_at')->get(),
        ]);
    }

    public function convertFund(Request $request)
    {
        $validated = $request->validate(['amount' => ['required', 'numeric', 'min:1', 'max:1000000']]);
        $amount = round((float) $validated['amount'], 2);

        $transfer = DB::transaction(function () use ($request, $amount) {
            $user = User::where('id', $request->user()->id)->lockForUpdate()->first();
            if ((float) $user->fund_wallet < $amount) abort(422, 'Insufficient Fund Wallet.');
            $user->decrement('fund_wallet', $amount);
            $user->increment('main_wallet', $amount);

            return Transfer::create([
                'from_user_id' => $user->id,
                'to_user_id' => $user->id,
                'type' => 'internal_convert',
                'amount' => $amount,
                'fee' => 0,
                'status' => 'Completed',
                'remark' => 'Fund Wallet to Main Wallet (1:1)',
            ]);
        });

        return response()->json(['message' => "Converted {$amount} USDT to Main Wallet!", 'transfer' => $transfer]);
    }

    public function convertHistory(Request $request)
    {
        return response()->json([
            'converts' => Transfer::where('type', 'internal_convert')
                ->where('from_user_id', $request->user()->id)->orderByDesc('created_at')->get(),
        ]);
    }

    public function packages()
    {
        return response()->json(['packages' => Package::where('is_active', true)->orderBy('amount')->get()]);
    }

    public function topup(Request $request)
    {
        $validated = $request->validate([
            'beneficiary_username' => ['required', 'string', 'max:50'],
            'package_id' => ['required', 'integer', 'exists:packages,id'],
        ]);

        $investment = DB::transaction(function () use ($request, $validated) {
            $buyer = User::where('id', $request->user()->id)->lockForUpdate()->first();
            $beneficiary = User::where('username', $validated['beneficiary_username'])
                ->orWhere('uid', $validated['beneficiary_username'])->lockForUpdate()->first();

            if (!$beneficiary) abort(422, 'Beneficiary not found.');

            $package = Package::findOrFail($validated['package_id']);
            $amount = (float) $package->amount;
            if ((float) $buyer->fund_wallet < $amount) abort(422, 'Insufficient Fund Wallet balance.');

            $buyer->decrement('fund_wallet', $amount);
            $beneficiary->increment('package_value', $amount);
            $beneficiary->increment('capping_limit', round($amount * (float) $package->capping_multiplier, 2));
            if ($beneficiary->status !== 'Active') {
                $beneficiary->update(['status' => 'Active', 'activated_at' => now()]);
            }

            $investment = Investment::create([
                'buyer_id' => $buyer->id,
                'beneficiary_id' => $beneficiary->id,
                'package_id' => $package->id,
                'package_name' => $package->name,
                'amount' => $amount,
                'status' => 'Active',
            ]);

            // 1. Direct Sponsor Bonus
            if ($beneficiary->sponsor_id) {
                $sponsor = User::where('id', $beneficiary->sponsor_id)->lockForUpdate()->first();
                if ($sponsor && $sponsor->status === 'Active') {
                    $directAmt = round($amount * ((float) $package->direct_bonus_percent / 100), 2);
                    $sponsor->increment('direct_income', $directAmt);
                    $sponsor->increment('main_wallet', $directAmt);
                    IncomeLog::create([
                        'user_id' => $sponsor->id,
                        'source_user_id' => $beneficiary->id,
                        'type' => 'direct',
                        'amount' => $directAmt,
                        'remark' => "Direct Income from {$beneficiary->username} ({$package->direct_bonus_percent}%)",
                    ]);
                }
            }

            // 2. Multi-Level Matrix Income (Up to 5 Levels via matrix_parent_id)
            $currParentId = $beneficiary->matrix_parent_id;
            for ($lvl = 1; $lvl <= 5 && $currParentId; $lvl++) {
                $upline = User::where('id', $currParentId)->lockForUpdate()->first();
                if (!$upline) break;
                if ($upline->status === 'Active') {
                    $lvlAmt = round($amount * ((float) $package->level_bonus_percent / 100) / $lvl, 2);
                    if ($lvlAmt > 0) {
                        $upline->increment('level_income', $lvlAmt);
                        $upline->increment('main_wallet', $lvlAmt);
                        IncomeLog::create([
                            'user_id' => $upline->id,
                            'source_user_id' => $beneficiary->id,
                            'type' => 'level',
                            'amount' => $lvlAmt,
                            'remark' => "Level {$lvl} Matrix Income from {$beneficiary->username}",
                        ]);
                    }
                }
                $currParentId = $upline->matrix_parent_id;
            }

            // 3. Global AutoPool Placement & Rebirth Trigger
            $this->placeInAutopool($beneficiary, $package, false);

            return $investment;
        });

        return response()->json(['message' => 'Hybrid Package & AutoPool activated!', 'investment' => $investment], 201);
    }

    public function orderHistory(Request $request)
    {
        $uid = $request->user()->id;
        return response()->json([
            'orders' => Investment::where('buyer_id', $uid)->orWhere('beneficiary_id', $uid)
                ->with(['buyer:id,uid,username', 'beneficiary:id,uid,username'])
                ->orderByDesc('created_at')->get(),
        ]);
    }

    public function withdraw(Request $request)
    {
        $minWithdraw = (float) SystemSetting::getValue('min_withdrawal_usdt', '10');
        $feePercent = (float) SystemSetting::getValue('withdrawal_fee_percent', '5');
        $autoSettle = SystemSetting::getValue('sandbox_auto_settle', '1') === '1';

        $validated = $request->validate([
            'amount_usdt' => ['required', 'numeric', "min:{$minWithdraw}", 'max:1000000'],
            'network' => ['nullable', 'in:BNB Smart Chain (BEP20),Ethereum (ERC20),TRON (TRC20)'],
            'destination_address' => ['required', 'string', 'max:100'],
            'instant_test_payout' => ['nullable', 'boolean'],
        ]);

        $network = $validated['network'] ?? 'BNB Smart Chain (BEP20)';
        if ($network === 'TRON (TRC20)' && !preg_match('/^T[a-zA-Z0-9]{33}$/', $validated['destination_address'])) {
            return response()->json(['message' => 'Invalid TRON (TRC20) address (must start with T).'], 422);
        } elseif ($network !== 'TRON (TRC20)' && !preg_match('/^0x[a-fA-F0-9]{40}$/', $validated['destination_address'])) {
            return response()->json(['message' => 'Invalid BEP20/ERC20 address (must start with 0x).'], 422);
        }

        $amount = round((float) $validated['amount_usdt'], 6);
        $fee = round($amount * ($feePercent / 100), 6);
        $net = round($amount - $fee, 6);
        $useInstant = ($validated['instant_test_payout'] ?? true) && $autoSettle;

        $withdrawal = DB::transaction(function () use ($request, $validated, $network, $amount, $fee, $net, $useInstant) {
            $user = User::where('id', $request->user()->id)->lockForUpdate()->first();
            if ((float) $user->main_wallet < $amount) abort(422, 'Insufficient Main Wallet balance.');
            $user->decrement('main_wallet', $amount);

            $txHash = null;
            $status = 'Pending';
            if ($useInstant) {
                $txHash = $network === 'TRON (TRC20)' ? bin2hex(random_bytes(32)) : '0x' . bin2hex(random_bytes(32));
                $status = 'Completed';
                $sandbox = CryptoWallet::where('user_id', $user->id)
                    ->where('address', $validated['destination_address'])
                    ->where('is_sandbox', true)->lockForUpdate()->first();
                if ($sandbox) $sandbox->increment('usdt_balance', $net);
            }

            return Withdrawal::create([
                'user_id' => $user->id,
                'wallet_source' => 'main_wallet',
                'amount_usdt' => $amount,
                'fee_usdt' => $fee,
                'net_usdt' => $net,
                'destination_address' => $validated['destination_address'],
                'network' => $network,
                'tx_hash' => $txHash,
                'is_test_payout' => $useInstant,
                'status' => $status,
                'reviewed_at' => $useInstant ? now() : null,
            ]);
        });

        return response()->json([
            'message' => $withdrawal->status === 'Completed' ? "Payout settled: {$net} USDT sent!" : 'Withdrawal queued for Admin approval.',
            'withdrawal' => $withdrawal,
        ], 201);
    }

    public function withdrawalHistory(Request $request)
    {
        return response()->json([
            'withdrawals' => Withdrawal::where('user_id', $request->user()->id)->orderByDesc('created_at')->get(),
        ]);
    }
}
