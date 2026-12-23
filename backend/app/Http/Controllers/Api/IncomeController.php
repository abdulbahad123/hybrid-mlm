<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\IncomeLog;
use Illuminate\Http\Request;

class IncomeController extends Controller
{
    public function details(Request $request, string $type)
    {
        if (!in_array($type, ['direct', 'level', 'rebirth', 'autopool'], true)) {
            abort(404, 'Invalid income type.');
        }

        $logs = IncomeLog::where('user_id', $request->user()->id)
            ->where('type', $type)
            ->with('sourceUser:id,uid,username')
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'type' => $type,
            'total' => round((float) $logs->sum('amount'), 2),
            'logs' => $logs,
        ]);
    }

    public function report(Request $request)
    {
        $query = IncomeLog::where('user_id', $request->user()->id)->with('sourceUser:id,uid,username');
        $range = $request->input('range', 'overall');
        if ($range === 'today') {
            $query->whereDate('created_at', today());
        } elseif ($range === 'yesterday') {
            $query->whereDate('created_at', today()->subDay());
        } elseif ($range === 'last_7_days') {
            $query->where('created_at', '>=', now()->subDays(7));
        } elseif ($range === 'custom') {
            if ($request->filled('from_date')) $query->whereDate('created_at', '>=', $request->from_date);
            if ($request->filled('to_date')) $query->whereDate('created_at', '<=', $request->to_date);
        }

        $logs = $query->orderByDesc('created_at')->get();
        $direct = round((float) $logs->where('type', 'direct')->sum('amount'), 2);
        $level = round((float) $logs->where('type', 'level')->sum('amount'), 2);
        $rebirth = round((float) $logs->where('type', 'rebirth')->sum('amount'), 2);
        $autopool = round((float) $logs->where('type', 'autopool')->sum('amount'), 2);

        return response()->json([
            'summary' => [
                'direct_income' => $direct,
                'level_income' => $level,
                'rebirth_income' => $rebirth,
                'autopool_income' => $autopool,
                'total_income' => round($direct + $level + $rebirth + $autopool, 2),
            ],
            'logs' => $logs,
        ]);
    }

    public function exportCsv(Request $request)
    {
        $logs = IncomeLog::where('user_id', $request->user()->id)->orderByDesc('created_at')->get();
        $csv = "ID,Type,Amount (USDT),Remark,Date\n";
        foreach ($logs as $l) {
            $r = str_replace('"', '""', $l->remark);
            $csv .= "{$l->id},{$l->type},{$l->amount},\"{$r}\",{$l->created_at->toDateTimeString()}\n";
        }
        return response($csv, 200, [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="hybrid-income-report.csv"',
        ]);
    }
}
