<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\IndexLoanRequest;
use App\Http\Requests\StoreLoanRequest;
use App\Http\Requests\UpdateLoanRequest;
use App\Http\Resources\LoanResource;
use App\Models\Loan;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class LoanController extends Controller
{
    public function index(IndexLoanRequest $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', Loan::class);

        $search = $request->input('search');

        $loans = Loan::query()
            ->where('user_id', $request->user()->id)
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

    public function store(StoreLoanRequest $request): JsonResponse
    {
        $this->authorize('create', Loan::class);

        $validated = $request->validated();
        $tagIds = $validated['tags'] ?? [];

        $loan = DB::transaction(function () use ($request, $validated, $tagIds): Loan {
            $loan = $request->user()->loans()->create(Arr::except($validated, ['tags']));
            $loan->tags()->sync($tagIds);

            return $this->loadRelations($loan);
        });

        return (new LoanResource($loan))->response()->setStatusCode(201);
    }

    public function show(Request $request, Loan $loan): LoanResource
    {
        $this->authorize('view', $loan);

        return new LoanResource($this->loadRelations($loan));
    }

    public function update(UpdateLoanRequest $request, Loan $loan): LoanResource
    {
        $this->authorize('update', $loan);

        $validated = $request->validated();
        $tagIds = Arr::get($validated, 'tags');

        $loan = DB::transaction(function () use ($loan, $validated, $tagIds): Loan {
            $loan->update(Arr::except($validated, ['tags']));

            if ($tagIds !== null) {
                $loan->tags()->sync($tagIds);
            }

            return $this->loadRelations($loan);
        });

        return new LoanResource($loan);
    }

    public function destroy(Request $request, Loan $loan): Response
    {
        $this->authorize('delete', $loan);
        $loan->delete();

        return response()->noContent();
    }

    public function markAsReturned(Request $request, Loan $loan): LoanResource|JsonResponse
    {
        $this->authorize('markAsReturned', $loan);

        if ($loan->is_returned) {
            return response()->json([
                'message' => 'This loan has already been returned.',
            ], 422);
        }

        $loan->update(['is_returned' => true]);

        return new LoanResource($this->loadRelations($loan));
    }

    private function loadRelations(Loan $loan): Loan
    {
        return $loan->load(['user:id,name,first_name,last_name,class,is_admin', 'material', 'tags:id,name']);
    }
}
