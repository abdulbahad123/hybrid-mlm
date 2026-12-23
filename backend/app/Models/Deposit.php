<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Deposit extends Model
{
    protected $fillable = [
        'user_id', 'type', 'payment_method', 'payment_type', 'amount_usdt',
        'tx_hash', 'wallet_address', 'proof_path', 'status', 'admin_remark', 'reviewed_by', 'reviewed_at',
    ];

    protected function casts(): array
    {
        return [
            'amount_usdt' => 'decimal:6',
            'reviewed_at' => 'datetime',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
