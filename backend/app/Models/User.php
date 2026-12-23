<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'uid', 'username', 'first_name', 'last_name', 'email', 'mobile', 'password', 'role',
        'sponsor_id', 'matrix_parent_id', 'matrix_position', 'wallet_address', 'status',
        'package_value', 'main_wallet', 'fund_wallet', 'direct_income', 'level_income',
        'rebirth_income', 'autopool_income', 'capping_limit', 'capping_earned', 'activated_at',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'activated_at' => 'datetime',
            'password' => 'hashed',
            'package_value' => 'decimal:2',
            'main_wallet' => 'decimal:2',
            'fund_wallet' => 'decimal:2',
            'direct_income' => 'decimal:2',
            'level_income' => 'decimal:2',
            'rebirth_income' => 'decimal:2',
            'autopool_income' => 'decimal:2',
            'capping_limit' => 'decimal:2',
            'capping_earned' => 'decimal:2',
        ];
    }

    public function sponsor()
    {
        return $this->belongsTo(User::class, 'sponsor_id');
    }

    public function directs()
    {
        return $this->hasMany(User::class, 'sponsor_id');
    }

    public function matrixChildren()
    {
        return $this->hasMany(User::class, 'matrix_parent_id')->orderBy('matrix_position');
    }

    public function autopoolEntries()
    {
        return $this->hasMany(AutopoolEntry::class);
    }

    public function cryptoWallets()
    {
        return $this->hasMany(CryptoWallet::class);
    }
}
