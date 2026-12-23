<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Package extends Model
{
    protected $fillable = [
        'name', 'amount', 'direct_bonus_percent', 'level_bonus_percent',
        'autopool_reward', 'rebirth_reward', 'capping_multiplier', 'is_active',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'direct_bonus_percent' => 'decimal:2',
            'level_bonus_percent' => 'decimal:2',
            'autopool_reward' => 'decimal:2',
            'rebirth_reward' => 'decimal:2',
            'capping_multiplier' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }
}
