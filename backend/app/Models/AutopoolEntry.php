<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AutopoolEntry extends Model
{
    protected $fillable = [
        'user_id', 'pool_level', 'pool_name', 'parent_entry_id', 'slot_position', 'is_rebirth', 'earned_amount', 'status',
    ];

    protected function casts(): array
    {
        return [
            'is_rebirth' => 'boolean',
            'earned_amount' => 'decimal:2',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function children()
    {
        return $this->hasMany(AutopoolEntry::class, 'parent_entry_id')->orderBy('slot_position');
    }
}
