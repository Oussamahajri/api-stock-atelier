<?php

use App\Http\Controllers\Api\AdminLoanController;
use App\Http\Controllers\Api\AdminMaterialController;
use App\Http\Controllers\Api\AdminUserController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\LoanController;
use App\Http\Controllers\Api\MaterialController;
use App\Http\Controllers\Api\TagController;
use Illuminate\Support\Facades\Route;

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function (): void {
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::patch('/loans/{loan}/return', [LoanController::class, 'markAsReturned']);
    Route::apiResource('/loans', LoanController::class);

    Route::apiResource('/tags', TagController::class);

    Route::get('/materials', [MaterialController::class, 'index']);
    Route::post('/materials/{material}/borrow', [MaterialController::class, 'borrow']);
});

Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function (): void {
    Route::get('/users', [AdminUserController::class, 'index']);
    Route::get('/loans', [AdminLoanController::class, 'index']);
    Route::patch('/loans/{loan}/approve', [AdminLoanController::class, 'approve']);
    Route::patch('/loans/{loan}/reject', [AdminLoanController::class, 'reject']);
    Route::patch('/loans/{loan}/return', [AdminLoanController::class, 'return']);

    Route::get('/materials', [AdminMaterialController::class, 'index']);
    Route::post('/materials', [AdminMaterialController::class, 'store']);
    Route::put('/materials/{material}', [AdminMaterialController::class, 'update']);
    Route::patch('/materials/{material}', [AdminMaterialController::class, 'update']);
    Route::delete('/materials/{material}', [AdminMaterialController::class, 'destroy']);
    Route::post('/materials/{material}/stock', [AdminMaterialController::class, 'adjustStock']);
    Route::get('/stock-movements', [AdminMaterialController::class, 'stockMovements']);
});
