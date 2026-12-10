<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BorrowMaterialRequest;
use App\Http\Requests\IndexMaterialRequest;
use App\Http\Resources\LoanResource;
use App\Http\Resources\MaterialResource;
use App\Models\Loan;
use App\Models\Material;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class MaterialController extends Controller
{
    public function index(IndexMaterialRequest $request): AnonymousResourceCollection
    {
        $search = $request->input('search');

        $materials = Material::query()
            ->when(filled($search), fn (Builder $query) => $query->where('name', 'like', "%{$search}%"))
            ->when(
                $request->boolean('available'),
                fn (Builder $query) => $query->where('stock', '>', 0),
            )
            ->orderBy('name')
            ->paginate($request->integer('per_page', 15));

        return MaterialResource::collection($materials);
    }

    public function borrow(BorrowMaterialRequest $request, Material $material): JsonResponse
    {
        abort_if($request->user()->is_admin, 403, 'Administrators cannot borrow materials.');

        $quantity = $request->integer('quantity');

        $loan = DB::transaction(function () use ($request, $material, $quantity): Loan {
            $locked = Material::whereKey($material->id)->lockForUpdate()->firstOrFail();

            abort_unless(
                $locked->stock >= $quantity,
                422,
                'Requested quantity exceeds available stock.',
            );

            $loan = $request->user()->loans()->create([
                'material_id' => $locked->id,
                'item_name' => $locked->name,
                'serial_code' => $locked->serial_code,
                'quantity' => $quantity,
                'status' => 'pending',
                'is_returned' => false,
            ]);

            return $loan->load(['user:id,name,first_name,last_name,class,is_admin', 'material', 'tags:id,name']);
        });

        return (new LoanResource($loan))->response()->setStatusCode(201);
    }
}
