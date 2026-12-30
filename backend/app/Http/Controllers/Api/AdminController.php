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

    public function genealogy(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $userId = $request->query('user_id');

        $root = null;
        if ($userId) {
            $root = User::find($userId);
        } elseif ($search !== '') {
            $root = User::where('uid', $search)
                ->orWhere('username', $search)
                ->orWhere('email', $search)
                ->orWhere('username', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")
                ->first();
        }
        if (!$root) {
            $root = User::where('email', 'user@gmail.com')->first()
                ?? User::where('role', 'user')->orderBy('id')->first()
                ?? User::orderBy('id')->first();
        }
        if (!$root) {
            return response()->json(['tree' => null, 'matrix_tree' => null, 'stats' => [], 'users_list' => []]);
        }

        $allUsers = User::select('id', 'uid', 'username', 'first_name', 'last_name', 'email', 'status', 'package_value', 'main_wallet', 'sponsor_id', 'matrix_parent_id', 'matrix_position', 'role')
            ->orderBy('id')
            ->get();

        $bySponsor = $allUsers->groupBy('sponsor_id');
        $byMatrix = $allUsers->groupBy('matrix_parent_id');
        $visited = [];
        $stats = [
            'total_downlines' => 0,
            'active_count' => 0,
            'inactive_count' => 0,
            'direct_count' => ($bySponsor->get($root->id) ?? collect())->count(),
            'total_business' => 0.0,
            'levels_deep' => 0,
        ];

        $buildSponsor = function (User $node, int $depth) use (&$buildSponsor, $bySponsor, &$visited, &$stats) {
            $visited[$node->id] = true;
            if ($depth > 0) {
                $stats['total_downlines']++;
                if (strtolower((string) $node->status) === 'active') {
                    $stats['active_count']++;
                } else {
                    $stats['inactive_count']++;
                }
                $stats['total_business'] += (float) $node->package_value;
                if ($depth > $stats['levels_deep']) {
                    $stats['levels_deep'] = $depth;
                }
            }

            $children = ($depth < 8)
                ? ($bySponsor->get($node->id) ?? collect())->filter(fn ($c) => !isset($visited[$c->id]))->values()
                : collect();

            return [
                'id' => $node->id,
                'uid' => $node->uid,
                'username' => $node->username,
                'name' => trim("{$node->first_name} {$node->last_name}"),
                'email' => $node->email,
                'status' => $node->status,
                'package_value' => (float) $node->package_value,
                'main_wallet' => (float) $node->main_wallet,
                'level' => $depth,
                'direct_count' => ($bySponsor->get($node->id) ?? collect())->count(),
                'children' => $children->map(fn ($c) => $buildSponsor($c, $depth + 1))->values(),
            ];
        };

        $matrixVisited = [];
        $buildMatrix = function (User $node, int $depth) use (&$buildMatrix, $byMatrix, &$matrixVisited) {
            $matrixVisited[$node->id] = true;
            $children = ($depth < 6)
                ? ($byMatrix->get($node->id) ?? collect())->sortBy('matrix_position')->filter(fn ($c) => !isset($matrixVisited[$c->id]))->values()
                : collect();

            return [
                'id' => $node->id,
                'uid' => $node->uid,
                'username' => $node->username,
                'name' => trim("{$node->first_name} {$node->last_name}"),
                'status' => $node->status,
                'package_value' => (float) $node->package_value,
                'position' => $node->matrix_position,
                'level' => $depth,
                'children' => $children->map(fn ($c) => $buildMatrix($c, $depth + 1))->values(),
            ];
        };

        $tree = $buildSponsor($root, 0);
        $matrixTree = $buildMatrix($root, 0);
        $stats['total_business'] = round($stats['total_business'], 2);

        $usersList = $allUsers->where('role', '!=', 'admin')->take(40)->map(fn ($u) => [
            'id' => $u->id,
            'uid' => $u->uid,
            'username' => $u->username,
            'email' => $u->email,
            'name' => trim("{$u->first_name} {$u->last_name}"),
        ])->values();

        return response()->json([
            'tree' => $tree,
            'matrix_tree' => $matrixTree,
            'stats' => $stats,
            'users_list' => $usersList,
        ]);
    }
}
