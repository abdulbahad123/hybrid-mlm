<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CryptoGatewayController;
use App\Http\Controllers\Api\CryptoSandboxController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\GenealogyController;
use App\Http\Controllers\Api\HybridFinancialController;
use App\Http\Controllers\Api\IncomeController;
use App\Http\Controllers\Api\SupportController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('/demo-login', [AuthController::class, 'demoLogin'])->middleware('throttle:login');
Route::post('/crypto/gateway/ipn', [CryptoGatewayController::class, 'ipnWebhook']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);

    Route::get('/dashboard/summary', [DashboardController::class, 'summary']);

    Route::prefix('crypto')->group(function () {
        Route::get('/wallets', [CryptoSandboxController::class, 'wallets']);
        Route::post('/wallets', [CryptoSandboxController::class, 'createWallet']);
        Route::post('/wallets/connect', [CryptoSandboxController::class, 'connectWallet']);
        Route::delete('/wallets/{id}', [CryptoSandboxController::class, 'deleteWallet']);
        Route::post('/wallets/faucet', [CryptoSandboxController::class, 'faucet'])->middleware('throttle:financial');
        Route::post('/deposit', [CryptoSandboxController::class, 'simulateDeposit'])->middleware('throttle:financial');
        Route::get('/mode', [CryptoGatewayController::class, 'modeInfo']);
        Route::post('/metamask/verify', [CryptoGatewayController::class, 'verifyMetamaskDeposit'])->middleware('throttle:financial');
        Route::post('/gateway/create', [CryptoGatewayController::class, 'createGatewayPayment'])->middleware('throttle:financial');
        Route::get('/gateway/status/{paymentId}', [CryptoGatewayController::class, 'checkGatewayPayment']);
    });

    Route::get('/fund/add-history', [HybridFinancialController::class, 'addFundHistory']);
    Route::post('/fund/transfer', [HybridFinancialController::class, 'transferFund'])->middleware('throttle:financial');
    Route::get('/fund/transfer-history', [HybridFinancialController::class, 'transferHistory']);
    Route::post('/fund/convert', [HybridFinancialController::class, 'convertFund'])->middleware('throttle:financial');
    Route::get('/fund/convert-history', [HybridFinancialController::class, 'convertHistory']);

    Route::get('/packages', [HybridFinancialController::class, 'packages']);
    Route::post('/topup', [HybridFinancialController::class, 'topup'])->middleware('throttle:financial');
    Route::get('/orders', [HybridFinancialController::class, 'orderHistory']);

    Route::post('/withdraw', [HybridFinancialController::class, 'withdraw'])->middleware('throttle:financial');
    Route::get('/withdrawals', [HybridFinancialController::class, 'withdrawalHistory']);

    Route::get('/genealogy/directs', [GenealogyController::class, 'directs']);
    Route::get('/genealogy/generation', [GenealogyController::class, 'generation']);
    Route::get('/genealogy/tree', [GenealogyController::class, 'fullTree']);
    Route::get('/genealogy/matrix', [GenealogyController::class, 'matrixTree']);
    Route::get('/genealogy/autopool', [GenealogyController::class, 'autopoolTree']);

    Route::get('/income/details/{type}', [IncomeController::class, 'details']);
    Route::get('/income/report', [IncomeController::class, 'report']);
    Route::get('/income/export', [IncomeController::class, 'exportCsv']);

    Route::get('/support/tickets', [SupportController::class, 'index']);
    Route::post('/support/tickets', [SupportController::class, 'store']);
    Route::post('/support/tickets/{id}/reply', [SupportController::class, 'reply']);

    Route::prefix('admin')->middleware('admin')->group(function () {
        Route::get('/overview', [AdminController::class, 'overview']);
        Route::get('/genealogy', [AdminController::class, 'genealogy']);
        Route::get('/users', [AdminController::class, 'users']);
        Route::patch('/users/{id}/status', [AdminController::class, 'updateUserStatus']);
        Route::post('/users/{id}/wallet', [AdminController::class, 'adjustWallet']);
        Route::get('/withdrawals', [AdminController::class, 'withdrawals']);
        Route::post('/withdrawals/{id}/review', [AdminController::class, 'reviewWithdrawal']);
        Route::get('/tickets', [AdminController::class, 'tickets']);
        Route::post('/tickets/{id}/reply', [AdminController::class, 'replyTicket']);
        Route::patch('/tickets/{id}/status', [AdminController::class, 'updateTicketStatus']);
        Route::get('/settings', [AdminController::class, 'settings']);
        Route::put('/settings', [AdminController::class, 'updateSettings']);
    });
});
