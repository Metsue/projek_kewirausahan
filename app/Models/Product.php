<?php

namespace App\Models;

use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['creator_id', 'title', 'status', 'published', 'data'])]
class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'creator_id');
    }

    protected function casts(): array
    {
        return ['published' => 'boolean', 'data' => 'array'];
    }

    public function forMarketplace(): array
    {
        return array_merge($this->data, [
            'id' => $this->id,
            'title' => $this->title,
            'status' => $this->status,
            'published' => $this->published,
            'creatorId' => $this->creator_id,
            'creatorName' => $this->creator?->name,
        ]);
    }
}
