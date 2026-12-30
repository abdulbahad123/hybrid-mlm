<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AutopoolEntry;
use App\Models\User;
use Illuminate\Http\Request;

class GenealogyController extends Controller
{
    public function directs(Request $request)
    {
        $query = User::where('sponsor_id', $request->user()->id)->with('sponsor:id,uid,username');
        if ($request->filled('status') && $request->status !== 'All') {
            $query->where('status', $request->status);
        }
        return response()->json(['members' => $query->orderByDesc('created_at')->get()]);
    }

    public function generation(Request $request)
    {
        $user = $request->user();
        $results = [];
        $queue = [$user->id];
        $visited = [$user->id => true];

        for ($level = 1; $level <= 10 && !empty($queue); $level++) {
            $children = User::whereIn('sponsor_id', $queue)->with('sponsor:id,uid,username')->get();
            $nextQueue = [];
            foreach ($children as $child) {
                if (!isset($visited[$child->id])) {
                    $visited[$child->id] = true;
                    $nextQueue[] = $child->id;
                    $child->level = $level;
                    $results[] = $child;
                }
            }
            $queue = $nextQueue;
        }

        $col = collect($results);
        if ($request->filled('status') && $request->status !== 'All') {
            $col = $col->where('status', $request->status);
        }
        if ($request->filled('level') && $request->level !== 'All') {
            $col = $col->where('level', (int) $request->level);
        }

        return response()->json(['members' => $col->values()]);
    }

    public function matrixTree(Request $request)
    {
        $user = $request->user();
        $build = function (User $node, int $depth) use (&$build) {
            $children = $depth < 3
                ? User::where('matrix_parent_id', $node->id)->orderBy('matrix_position')->get()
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
                'children' => $children->map(fn ($c) => $build($c, $depth + 1))->values(),
            ];
        };

        return response()->json(['tree' => $build($user, 0)]);
    }

    public function autopoolTree(Request $request)
    {
        $poolLevel = (int) $request->input('pool_level', 1);
        $userEntries = AutopoolEntry::where('user_id', $request->user()->id)
            ->orderBy('id')->get();

        $rootEntry = AutopoolEntry::where('pool_level', $poolLevel)->orderBy('id')->first();
        $buildPool = function (?AutopoolEntry $entry, int $depth) use (&$buildPool) {
            if (!$entry) return null;
            $entry->loadMissing('user:id,uid,username,first_name,last_name,status');
            $children = $depth < 3
                ? AutopoolEntry::where('parent_entry_id', $entry->id)->orderBy('slot_position')->get()
                : collect();

            return [
                'id' => $entry->id,
                'uid' => $entry->user?->uid,
                'username' => $entry->user?->username,
                'name' => trim(($entry->user?->first_name ?? '') . ' ' . ($entry->user?->last_name ?? '')),
                'pool_name' => $entry->pool_name,
                'is_rebirth' => $entry->is_rebirth,
                'earned_amount' => (float) $entry->earned_amount,
                'status' => $entry->status,
                'slot_position' => $entry->slot_position,
                'children' => $children->map(fn ($c) => $buildPool($c, $depth + 1))->values(),
            ];
        };

        return response()->json([
            'my_entries' => $userEntries,
            'pool_tree' => $buildPool($rootEntry, 0),
        ]);
    }

    public function fullTree(Request $request)
    {
        $root = $request->user();
        $allUsers = User::select('id', 'uid', 'username', 'first_name', 'last_name', 'status', 'package_value', 'sponsor_id', 'matrix_parent_id', 'matrix_position')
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
                'status' => $node->status,
                'package_value' => (float) $node->package_value,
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

        return response()->json([
            'tree' => $tree,
            'matrix_tree' => $matrixTree,
            'stats' => $stats,
        ]);
    }
}
