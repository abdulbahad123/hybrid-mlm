<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AutopoolEntry;
use App\Models\IncomeLog;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function summary(Request $request)
    {
        $user = $request->user()->load('sponsor:id,uid,username,first_name,last_name');

        $directs = User::where('sponsor_id', $user->id)->get(['id', 'status', 'package_value']);
        $totalDirects = $directs->count();
        $activeDirects = $directs->where('status', 'Active')->count();
        $inactiveDirects = $totalDirects - $activeDirects;

        $totalGen = 0;
        $activeGen = 0;
        $teamBusiness = 0.0;
        $queue = $directs->pluck('id')->all();
        $visited = [$user->id => true];
        foreach ($directs as $d) {
            $visited[$d->id] = true;
            $totalGen++;
            if ($d->status === 'Active') $activeGen++;
            $teamBusiness += (float) $d->package_value;
        }
        $lvl = 1;
        while (!empty($queue) && $lvl < 10) {
            $children = User::whereIn('sponsor_id', $queue)->get(['id', 'status', 'package_value']);
            $queue = [];
            foreach ($children as $c) {
                if (!isset($visited[$c->id])) {
                    $visited[$c->id] = true;
                    $queue[] = $c->id;
                    $totalGen++;
                    if ($c->status === 'Active') $activeGen++;
                    $teamBusiness += (float) $c->package_value;
                }
            }
            $lvl++;
        }

        $today = now()->startOfDay();
        $todayDirect = (float) IncomeLog::where('user_id', $user->id)->where('type', 'direct')->where('created_at', '>=', $today)->sum('amount');
        $todayLevel = (float) IncomeLog::where('user_id', $user->id)->where('type', 'level')->where('created_at', '>=', $today)->sum('amount');
        $todayRebirth = (float) IncomeLog::where('user_id', $user->id)->where('type', 'rebirth')->where('created_at', '>=', $today)->sum('amount');

        $direct = (float) $user->direct_income;
        $level = (float) $user->level_income;
        $rebirth = (float) $user->rebirth_income;
        $autopool = (float) $user->autopool_income;
        $totalIncome = round($direct + $level + $rebirth + $autopool, 2);

        $payoutRejected = (float) \App\Models\Withdrawal::where('user_id', $user->id)->where('status', 'Rejected')->sum('amount_usdt');
        $payoutReleased = (float) \App\Models\Withdrawal::where('user_id', $user->id)->where('status', 'Completed')->sum('amount_usdt');
        $payoutPending = (float) \App\Models\Withdrawal::where('user_id', $user->id)->where('status', 'Pending')->sum('amount_usdt');

        $recentEarnings = IncomeLog::where('user_id', $user->id)->orderByDesc('created_at')->limit(15)->get();

        $cappingLimit = (float) $user->capping_limit;
        $cappingEarned = (float) $user->capping_earned;
        $cappingRemaining = max(0, round($cappingLimit - $cappingEarned, 2));
        $cappingPct = $cappingLimit > 0 ? min(100, round(($cappingEarned / $cappingLimit) * 100, 2)) : 0;

        $userPoolEntries = AutopoolEntry::where('user_id', $user->id)->get()->groupBy('pool_level');

        return response()->json([
            'user' => $user,
            'incomes' => [
                'direct_income' => $direct,
                'today_direct' => $todayDirect,
                'direct_pct' => $totalIncome > 0 ? round(($direct / $totalIncome) * 100, 2) : 0,
                'level_income' => $level,
                'today_level' => $todayLevel,
                'level_pct' => $totalIncome > 0 ? round(($level / $totalIncome) * 100, 2) : 0,
                'rebirth_income' => $rebirth,
                'today_rebirth' => $todayRebirth,
                'rebirth_pct' => $totalIncome > 0 ? round(($rebirth / $totalIncome) * 100, 2) : 0,
                'autopool_income' => $autopool,
                'total_income' => $totalIncome,
            ],
            'team' => [
                'total_directs' => $totalDirects,
                'active_directs' => $activeDirects,
                'inactive_directs' => $inactiveDirects,
                'total_generation' => $totalGen,
                'active_generation' => $activeGen,
                'team_business' => round($teamBusiness, 2),
                'autopool_slots' => AutopoolEntry::where('user_id', $user->id)->count(),
            ],
            'payout_stats' => [
                'rejected' => round($payoutRejected, 2),
                'released' => round($payoutReleased, 2),
                'pending' => round($payoutPending, 2),
            ],
            'package_details' => [
                'package_value' => (float) $user->package_value,
                'eligible' => $cappingLimit,
                'max_earning' => '3X',
                'remaining' => $cappingRemaining,
                'progress_pct' => $cappingPct,
            ],
            'user_pool_levels' => $userPoolEntries->keys()->values(),
            'recent_earnings' => $recentEarnings,
            'settings' => [
                'withdrawal_fee_percent' => (float) SystemSetting::getValue('withdrawal_fee_percent', '5'),
                'min_withdrawal_usdt' => (float) SystemSetting::getValue('min_withdrawal_usdt', '10'),
                'sandbox_auto_settle' => SystemSetting::getValue('sandbox_auto_settle', '1') === '1',
            ],
        ]);
    }
}
