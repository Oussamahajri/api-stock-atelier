<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\IndexLoanRequest;
use App\Http\Resources\LoanResource;
use App\Models\Loan;
use App\Models\Material;
use App\Models\StockMovement;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class AdminLoanController extends Controller
{
    public function index(IndexLoanRequest $request): AnonymousResourceCollection
    {
        $this->authorize('viewAll', Loan::class);

        $search = $request->input('search');

        $loans = Loan::query()
            ->with(['user:id,name,first_name,last_name,class,is_admin', 'material', 'tags:id,name'])
            ->when(filled($search), fn (Builder $query) => $query->where('item_name', 'like', "%{$search}%"))
            ->when(
                $request->has('is_returned'),
                fn (Builder $query) => $query->where('is_returned', $request->boolean('is_returned')),
            )
            ->when(
                $request->filled('status'),
                fn (Builder $query) => $query->where('status', $request->input('status')),
            )
            ->latest()
            ->paginate($request->integer('per_page', 15));

        return LoanResource::collection($loans);
    }

    public function approve(Request $request, Loan $loan): LoanResource|JsonResponse
    {
        $this->authorize('approve', $loan);

        if ($loan->status !== 'pending') {
            return response()->json([
                'message' => 'Only pending borrowing requests can be approved.',
            ], 422);
        }

        $loan = DB::transaction(function () use ($request, $loan): Loan {
            $material = Material::whereKey($loan->material_id)->lockForUpdate()->firstOrFail();

            abort_unless(
                $material->stock >= $loan->quantity,
                422,
                'Insufficient available stock.',
            );

            $material->decrement('stock', $loan->quantity);
            StockMovement::record($material, $request->user(), 'out', $loan->quantity, 'loan approved', $loan);

            $loan->update([
                'status' => 'approved',
                'approved_at' => now(),
                'borrowed_at' => now(),
                'is_returned' => false,
            ]);

            return $this->loadRelations($loan);
        });

        return new LoanResource($loan);
    }

    public function reject(Request $request, Loan $loan): LoanResource|JsonResponse
    {
        $this->authorize('reject', $loan);

        if ($loan->status !== 'pending') {
            return response()->json([
                'message' => 'Only pending borrowing requests can be rejected.',
            ], 422);
        }

        $loan->update([
            'status' => 'rejected',
            'rejected_at' => now(),
        ]);

        return new LoanResource($this->loadRelations($loan));
    }

    public function return(Request $request, Loan $loan): LoanResource|JsonResponse
    {
        $this->authorize('return', $loan);

        if (! in_array($loan->status, ['approved', 'borrowed'], true) || $loan->is_returned) {
            return response()->json([
                'message' => 'This borrowing record is not currently borrowed.',
            ], 422);
        }

        $loan = DB::transaction(function () use ($request, $loan): Loan {
            $material = Material::whereKey($loan->material_id)->lockForUpdate()->firstOrFail();

            $material->increment('stock', $loan->quantity);
            StockMovement::record($material, $request->user(), 'in', $loan->quantity, 'loan returned', $loan);

            $loan->update([
                'status' => 'returned',
                'returned_at' => now(),
                'is_returned' => true,
            ]);

            return $this->loadRelations($loan);
        });

        return new LoanResource($loan);
    }

    private function loadRelations(Loan $loan): Loan
    {
        return $loan->load(['user:id,name,first_name,last_name,class,is_admin', 'material', 'tags:id,name']);
    }
}
