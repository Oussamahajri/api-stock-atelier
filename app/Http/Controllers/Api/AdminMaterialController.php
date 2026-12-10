<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdjustStockRequest;
use App\Http\Requests\IndexMaterialRequest;
use App\Http\Requests\StoreMaterialRequest;
use App\Http\Requests\UpdateMaterialRequest;
use App\Http\Resources\MaterialResource;
use App\Http\Resources\StockMovementResource;
use App\Models\Material;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class AdminMaterialController extends Controller
{
    public function index(IndexMaterialRequest $request): AnonymousResourceCollection
    {
        $materials = Material::query()
            ->orderBy('name')
            ->paginate($request->integer('per_page', 15));

        return MaterialResource::collection($materials);
    }

    public function store(StoreMaterialRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $material = DB::transaction(function () use ($request, $validated): Material {
            $material = Material::create($validated);

            if ($material->stock > 0) {
                StockMovement::record($material, $request->user(), 'in', $material->stock, 'initial stock');
            }

            return $material;
        });

        return (new MaterialResource($material))->response()->setStatusCode(201);
    }

    public function update(UpdateMaterialRequest $request, Material $material): MaterialResource
    {
        $validated = $request->validated();
        $stock = Arr::get($validated, 'stock');
        $attributes = Arr::except($validated, ['stock']);

        $material = DB::transaction(function () use ($request, $material, $attributes, $stock): Material {
            $locked = Material::whereKey($material->id)->lockForUpdate()->firstOrFail();

            if ($attributes !== []) {
                $locked->update($attributes);
            }

            if ($stock !== null && $stock !== $locked->stock) {
                $difference = $stock - $locked->stock;
                $locked->update(['stock' => $stock]);
                StockMovement::record(
                    $locked,
                    $request->user(),
                    $difference > 0 ? 'in' : 'out',
                    abs($difference),
                    'stock correction',
                );
            }

            return $locked;
        });

        return new MaterialResource($material);
    }

    public function destroy(Material $material): Response
    {
        $material->delete();

        return response()->noContent();
    }

    public function adjustStock(AdjustStockRequest $request, Material $material): MaterialResource
    {
        $validated = $request->validated();
        $direction = $validated['direction'];
        $quantity = (int) $validated['quantity'];
        $reason = $validated['reason'] ?? 'manual adjustment';

        $material = DB::transaction(function () use ($request, $material, $direction, $quantity, $reason): Material {
            $locked = Material::whereKey($material->id)->lockForUpdate()->firstOrFail();

            if ($direction === 'out') {
                abort_unless($locked->stock >= $quantity, 422, 'Stock cannot be negative.');
                $locked->decrement('stock', $quantity);
            } else {
                $locked->increment('stock', $quantity);
            }

            StockMovement::record($locked, $request->user(), $direction, $quantity, $reason);

            return $locked;
        });

        return new MaterialResource($material);
    }

    public function stockMovements(Request $request): AnonymousResourceCollection
    {
        $movements = StockMovement::query()
            ->with(['material', 'user:id,name,first_name,last_name,class,is_admin', 'loan'])
            ->latest()
            ->paginate($request->integer('per_page', 15));

        return StockMovementResource::collection($movements);
    }
}
