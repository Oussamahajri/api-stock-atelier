<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StockMovementResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'material' => $this->whenLoaded('material', fn () => new MaterialResource($this->material)),
            'user' => $this->whenLoaded('user', fn () => new UserResource($this->user)),
            'loan_id' => $this->loan_id,
            'direction' => $this->direction,
            'quantity' => $this->quantity,
            'reason' => $this->reason,
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
