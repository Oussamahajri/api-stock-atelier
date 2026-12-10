<?php

namespace App\Models;

use Database\Factories\StockMovementFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['material_id', 'user_id', 'loan_id', 'direction', 'quantity', 'reason'])]
class StockMovement extends Model
{
    /** @use HasFactory<StockMovementFactory> */
    use HasFactory;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
        ];
    }

    /**
     * Get the material whose stock moved.
     */
    public function material(): BelongsTo
    {
        return $this->belongsTo(Material::class);
    }

    /**
     * Get the user who caused the stock movement.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the borrowing record that caused the stock movement.
     */
    public function loan(): BelongsTo
    {
        return $this->belongsTo(Loan::class);
    }

    /**
     * Record a stock movement for a material.
     */
    public static function record(
        Material $material,
        ?User $user,
        string $direction,
        int $quantity,
        string $reason,
        ?Loan $loan = null,
    ): self {
        return static::create([
            'material_id' => $material->id,
            'user_id' => $user?->id,
            'loan_id' => $loan?->id,
            'direction' => $direction,
            'quantity' => $quantity,
            'reason' => $reason,
        ]);
    }
}
