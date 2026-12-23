<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AutopoolEntry;
use App\Models\CryptoWallet;
use App\Models\Deposit;
use App\Models\Investment;
use App\Models\SupportTicket;
use App\Models\SystemSetting;
use App\Models\TicketMessage;
use App\Models\User;
use App\Models\Withdrawal;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminController extends Controller
{
    public function overview()
    {
        return response()->json([
            'stats' => [
                'total_users' => User::where('role', 'user')->count(),
                'active_users' => User::where('role', 'user')->where('status', 'Active')->count(),
                'total_deposits' => (float) Deposit::where('status', 'Completed')->sum('amount_usdt'),
                'total_investments' => (float) Investment::sum('amount'),
                'total_withdrawals' => (float) Withdrawal::where('status', 'Completed')->sum('amount_usdt'),
                'pending_withdrawals' => Withdrawal::where('status', 'Pending')->count(),
                'autopool_entries' => AutopoolEntry::count(),
                'open_tickets' => SupportTicket::where('status', '!=', 'Closed')->count(),
            ],
        ]);
    }

    public function users()
    {
        return response()->json([
            'users' => User::where('role', 'user')->with('sponsor:id,uid,username')->orderByDesc('id')->get(),
        ]);
    }

    public function updateUserStatus(Request $request, int $id)
    {
        $validated = $request->validate(['status' => ['required', 'in:Active,Inactive,Suspended']]);
        $user = User::where('role', 'user')->findOrFail($id);
        $user->update(['status' => $validated['status']]);
        return response()->json(['message' => 'Status updated.', 'user' => $user]);
    }

    public function adjustWallet(Request $request, int $id)
    {
        $validated = $request->validate([
            'wallet' => ['required', 'in:main_wallet,fund_wallet'],
            'action' => ['required', 'in:credit,debit'],
            'amount' => ['required', 'numeric', 'min:0.01', 'max:10000000'],
        ]);

        $user = DB::transaction(function () use ($id, $validated) {
            $user = User::where('role', 'user')->lockForUpdate()->findOrFail($id);
            $col = $validated['wallet'];
            $amt = round((float) $validated['amount'], 2);
            if ($validated['action'] === 'debit') {
                if ((float) $user->$col < $amt) abort(422, 'Insufficient balance.');
                $user->decrement($col, $amt);
            } else {
                $user->increment($col, $amt);
            }
            return $user->fresh();
        });

        return response()->json(['message' => 'Wallet adjusted.', 'user' => $user]);
    }

    public function withdrawals()
    {
        return response()->json([
            'withdrawals' => Withdrawal::with('user:id,uid,username,email')->orderByDesc('created_at')->get(),
        ]);
    }

    public function reviewWithdrawal(Request $request, int $id)
    {
        $validated = $request->validate([
            'action' => ['required', 'in:approve,reject'],
            'tx_hash' => ['nullable', 'string', 'max:140'],
        ]);

        $w = DB::transaction(function () use ($request, $id, $validated) {
            $w = Withdrawal::lockForUpdate()->findOrFail($id);
            if ($w->status !== 'Pending') abort(422, 'Already reviewed.');

            if ($validated['action'] === 'approve') {
                $txHash = $validated['tx_hash'] ?: ('0x' . bin2hex(random_bytes(32)));
                $sandbox = CryptoWallet::where('address', $w->destination_address)->where('is_sandbox', true)->lockForUpdate()->first();
                if ($sandbox) $sandbox->increment('usdt_balance', (float) $w->net_usdt);
                $w->update(['status' => 'Completed', 'tx_hash' => $txHash, 'reviewed_by' => $request->user()->id, 'reviewed_at' => now()]);
            } else {
                User::where('id', $w->user_id)->lockForUpdate()->increment('main_wallet', (float) $w->amount_usdt);
                $w->update(['status' => 'Rejected', 'reviewed_by' => $request->user()->id, 'reviewed_at' => now()]);
            }
            return $w->fresh('user:id,uid,username,email');
        });

        return response()->json(['message' => "Withdrawal {$w->status}.", 'withdrawal' => $w]);
    }

    public function tickets()
    {
        return response()->json([
            'tickets' => SupportTicket::with(['user:id,uid,username', 'messages.sender:id,uid,username,role'])->orderByDesc('created_at')->get(),
        ]);
    }

    public function replyTicket(Request $request, int $id)
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'min:1', 'max:2000'],
            'status' => ['nullable', 'in:Open,Pending,Waiting,Closed'],
        ]);
        $ticket = SupportTicket::findOrFail($id);
        TicketMessage::create([
            'ticket_id' => $ticket->id,
            'sender_id' => $request->user()->id,
            'sender_role' => 'admin',
            'message' => $validated['message'],
        ]);
        $ticket->update(['status' => $validated['status'] ?? 'Pending']);
        return response()->json(['message' => 'Reply sent.']);
    }

    public function updateTicketStatus(Request $request, int $id)
    {
        $validated = $request->validate(['status' => ['required', 'in:Open,Pending,Waiting,Closed']]);
        $ticket = SupportTicket::findOrFail($id);
        $ticket->update(['status' => $validated['status']]);
        return response()->json(['message' => 'Status updated.', 'ticket' => $ticket]);
    }

    public function settings()
    {
        return response()->json(['settings' => SystemSetting::pluck('value', 'key')]);
    }

    public function updateSettings(Request $request)
    {
        $validated = $request->validate([
            'withdrawal_fee_percent' => ['required', 'numeric', 'min:0', 'max:50'],
            'min_withdrawal_usdt' => ['required', 'numeric', 'min:1'],
            'sandbox_auto_settle' => ['required', 'in:0,1'],
            'crypto_mode' => ['required', 'in:sandbox,metamask_bep20,nowpayments_sandbox,nowpayments_live'],
            'nowpayments_api_key' => ['nullable', 'string', 'max:200'],
            'nowpayments_ipn_secret' => ['nullable', 'string', 'max:200'],
            'bsc_rpc_url' => ['nullable', 'url', 'max:255'],
            'bsc_chain_id' => ['nullable', 'string', 'max:20'],
            'usdt_contract_address' => ['nullable', 'string', 'max:120'],
            'company_usdt_address' => ['nullable', 'string', 'max:120'],
        ]);
        foreach ($validated as $k => $v) {
            if ($v !== null) SystemSetting::setValue($k, (string) $v);
        }
        return response()->json(['message' => 'Settings saved.', 'settings' => SystemSetting::pluck('value', 'key')]);
    }
}
