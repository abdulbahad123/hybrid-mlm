<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Deposit;
use App\Models\SystemSetting;
use App\Models\User;
use App\Services\CryptoGatewayService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CryptoGatewayController extends Controller
{
    public function modeInfo()
    {
        return response()->json([
            'crypto_mode' => SystemSetting::getValue('crypto_mode', 'sandbox'),
            'bsc_chain_id' => SystemSetting::getValue('bsc_chain_id', '0x38'),
            'usdt_contract' => SystemSetting::getValue('usdt_contract_address', '0x55d398326f99059fF775485246999027B3197955'),
            'company_usdt_address' => SystemSetting::getValue('company_usdt_address'),
        ]);
    }

    public function verifyMetamaskDeposit(Request $request, CryptoGatewayService $gateway)
    {
        $validated = $request->validate([
            'tx_hash' => ['required', 'regex:/^0x[a-fA-F0-9]{64}$/'],
            'amount_usdt' => ['required', 'numeric', 'min:0.001', 'max:100000'],
            'wallet_address' => ['required', 'regex:/^0x[a-fA-F0-9]{40}$/'],
        ]);

        if (Deposit::where('tx_hash', $validated['tx_hash'])->exists()) {
            return response()->json(['message' => 'Transaction hash already credited.'], 422);
        }

        $gateway->verifyBscTransaction($validated['tx_hash']);
        $amountUsdt = round((float) $validated['amount_usdt'], 6);

        $deposit = DB::transaction(function () use ($request, $validated, $amountUsdt) {
            $deposit = Deposit::create([
                'user_id' => $request->user()->id,
                'type' => 'web3_usdt',
                'payment_method' => 'USDT_BEP20_ONCHAIN',
                'amount_usdt' => $amountUsdt,
                'tx_hash' => $validated['tx_hash'],
                'wallet_address' => $validated['wallet_address'],
                'status' => 'Completed',
            ]);
            User::where('id', $request->user()->id)->lockForUpdate()->increment('fund_wallet', $amountUsdt);
            return $deposit;
        });

        return response()->json(['message' => "Verified! {$amountUsdt} USDT credited.", 'deposit' => $deposit]);
    }

    public function createGatewayPayment(Request $request, CryptoGatewayService $gateway)
    {
        $validated = $request->validate([
            'amount_usdt' => ['required', 'numeric', 'min:1', 'max:100000'],
            'network' => ['nullable', 'in:BEP20,ERC20,TRC20'],
        ]);

        $net = $validated['network'] ?? 'BEP20';
        $payCurrency = match ($net) {
            'ERC20' => 'usdterc20',
            'TRC20' => 'usdttrc20',
            default => 'usdtbsc',
        };

        $amountUsdt = round((float) $validated['amount_usdt'], 2);
        $orderId = 'HYB-' . $request->user()->uid . '-' . time();
        $payment = $gateway->createNowPaymentsPayment($amountUsdt, $orderId, url('/api/crypto/gateway/ipn'), $payCurrency);

        $deposit = Deposit::create([
            'user_id' => $request->user()->id,
            'type' => 'web3_usdt',
            'payment_method' => "NOWPAYMENTS_USDT_{$net}",
            'payment_type' => $orderId,
            'amount_usdt' => (float) ($payment['pay_amount'] ?? $amountUsdt),
            'tx_hash' => (string) ($payment['payment_id'] ?? $orderId),
            'wallet_address' => $payment['pay_address'] ?? null,
            'status' => 'Pending',
        ]);

        return response()->json(['message' => 'Payment address created.', 'payment' => $payment, 'deposit' => $deposit], 201);
    }

    public function checkGatewayPayment(Request $request, string $paymentId, CryptoGatewayService $gateway)
    {
        $deposit = Deposit::where('user_id', $request->user()->id)->where('tx_hash', $paymentId)->firstOrFail();
        if ($deposit->status === 'Completed') {
            return response()->json(['status' => 'Completed', 'deposit' => $deposit]);
        }

        $info = $gateway->getNowPaymentsStatus($paymentId);
        $gwStatus = $info['payment_status'] ?? 'waiting';

        if (in_array($gwStatus, ['finished', 'confirmed'], true)) {
            DB::transaction(function () use ($deposit) {
                $locked = Deposit::where('id', $deposit->id)->lockForUpdate()->first();
                if ($locked->status !== 'Completed') {
                    $locked->update(['status' => 'Completed', 'reviewed_at' => now()]);
                    User::where('id', $locked->user_id)->lockForUpdate()->increment('fund_wallet', (float) $locked->amount_usdt);
                }
            });
        } elseif (in_array($gwStatus, ['failed', 'expired', 'refunded'], true)) {
            $deposit->update(['status' => 'Rejected']);
        }

        return response()->json(['gateway_status' => $gwStatus, 'deposit' => $deposit->fresh()]);
    }

    public function ipnWebhook(Request $request, CryptoGatewayService $gateway)
    {
        $payload = $request->all();
        if (!$gateway->verifyNowPaymentsIpn($payload, $request->header('x-nowpayments-sig'))) {
            return response()->json(['message' => 'Invalid IPN signature.'], 403);
        }

        $paymentId = (string) ($payload['payment_id'] ?? '');
        if ($paymentId && in_array($payload['payment_status'] ?? '', ['finished', 'confirmed'], true)) {
            DB::transaction(function () use ($paymentId) {
                $deposit = Deposit::where('tx_hash', $paymentId)->lockForUpdate()->first();
                if ($deposit && $deposit->status === 'Pending') {
                    $deposit->update(['status' => 'Completed', 'reviewed_at' => now()]);
                    User::where('id', $deposit->user_id)->lockForUpdate()->increment('fund_wallet', (float) $deposit->amount_usdt);
                }
            });
        }

        return response()->json(['ok' => true]);
    }
}
