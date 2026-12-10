<?php

namespace App\Models;

use Database\Factories\LoanFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable(['user_id', 'material_id', 'item_name', 'serial_code', 'quantity', 'due_date', 'is_returned', 'status', 'approved_at', 'borrowed_at', 'returned_at', 'rejected_at'])]
class Loan extends Model
{
    /** @use HasFactory<LoanFactory> */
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
            'due_date' => 'date:Y-m-d',
            'is_returned' => 'boolean',
            'approved_at' => 'datetime',
            'borrowed_at' => 'datetime',
            'returned_at' => 'datetime',
            'rejected_at' => 'datetime',
        ];
    }

    /**
     * Get the user who owns the loan.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the material requested in the borrowing record.
     */
    public function material(): BelongsTo
    {
        return $this->belongsTo(Material::class);
    }

    /**
     * Determine whether the loan belongs to the material borrowing workflow.
     */
    public function isMaterialRequest(): bool
    {
        return $this->material_id !== null;
    }

    /**
     * Get the tags associated with the loan.
     */
    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class);
    }
}
