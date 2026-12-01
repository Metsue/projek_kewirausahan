<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['product_id', 'reviewer_id', 'decision', 'note', 'submitted_label', 'reviewed_label', 'reviewer_name'])]
class CurationEvent extends Model
{
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function forMarketplace(): array
    {
        return [
            'id' => 'KRS-'.str_pad((string) $this->id, 6, '0', STR_PAD_LEFT),
            'productId' => $this->product_id,
            'product' => $this->product?->title ?? '',
            'submitted' => $this->submitted_label,
            'reviewed' => $this->reviewed_label,
            'decision' => $this->decision,
            'note' => $this->note,
            'reviewer' => $this->reviewer_name,
        ];
    }
}
