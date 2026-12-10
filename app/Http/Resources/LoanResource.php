<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LoanResource extends JsonResource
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
            'created_at' => $this->created_at?->toISOString(),
            'item_name' => $this->item_name,
            'serial_code' => $this->serial_code,
            'quantity' => $this->quantity,
            'due_date' => $this->due_date?->toDateString(),
            'is_returned' => $this->is_returned,
            'status' => $this->status,
            'approved_at' => $this->approved_at?->toISOString(),
            'borrowed_at' => $this->borrowed_at?->toISOString(),
            'returned_at' => $this->returned_at?->toISOString(),
            'rejected_at' => $this->rejected_at?->toISOString(),
            'user' => $this->whenLoaded('user', fn () => new UserResource($this->user)),
            'material' => $this->whenLoaded('material', fn () => new MaterialResource($this->material)),
            'tags' => $this->whenLoaded('tags', fn () => TagResource::collection($this->tags)),
        ];
    }
}
