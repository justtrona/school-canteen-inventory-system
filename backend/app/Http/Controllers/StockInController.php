<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\StockInReceipt;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Services\InventoryCostingService;
use Brick\Math\BigDecimal;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class StockInController extends Controller
{
    public function __construct(
        private readonly InventoryCostingService $inventoryCostingService
    ) {
    }

    public function index(Request $request): Response
    {
        $search = trim(
            (string) $request->query('search', '')
        );

        $stockIns = StockMovement::query()
            ->with([
                'product:id,sku,name,unit_of_measure',
                'stockInReceipt',
                'stockInReceipt.supplier',
                'user:id,name',
            ])
            ->whereIn('type', ['in', 'stock_in'])
            ->when($search !== '', function ($query) use ($search) {
                $query->whereHas(
                    'product',
                    function ($productQuery) use ($search) {
                        $productQuery
                            ->where('name', 'like', "%{$search}%")
                            ->orWhere('sku', 'like', "%{$search}%");
                    }
                );
            })
            ->latest()
            ->paginate(10)
            ->withQueryString();

        $products = Product::query()
            ->whereNull('archived_at')
            ->where('is_active', true)
            ->orderBy('name')
            ->get([
                'id',
                'sku',
                'name',
                'price',
                'quantity',
                'unit_of_measure',
            ]);

        $suppliers = Supplier::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        return Inertia::render('Inventory/StockIn/Index', [
            'stockIns' => $stockIns,
            'products' => $products,
            'suppliers' => $suppliers,
            'filters' => [
                'search' => $search,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $request->merge([
            'reference_number' => trim(
                (string) $request->input(
                    'reference_number',
                    ''
                )
            ),
            'notes' => trim(
                (string) $request->input('notes', '')
            ) ?: null,
        ]);

        $validated = $request->validate([
            'product_id' => [
                'required',
                'integer',
                'exists:products,id',
            ],
            'supplier_id' => [
                'nullable',
                'integer',
                'exists:suppliers,id',
            ],
            'quantity' => [
                'required',
                'numeric',
                'gt:0',
                'max:999999999.999',
                'decimal:0,3',
            ],
            'unit_cost' => [
                'required',
                'numeric',
                'gt:0',
                'max:99999999.99',
                'decimal:0,2',
            ],
            'reference_number' => [
                'nullable',
                'string',
                'max:50',
            ],
            'received_at' => [
                'required',
                'date',
            ],
            'notes' => [
                'nullable',
                'string',
                'max:5000',
            ],
        ], [
            'product_id.required' =>
                'Please select a product.',
            'product_id.exists' =>
                'The selected product does not exist.',
            'quantity.required' =>
                'Please enter the received quantity.',
            'quantity.gt' =>
                'Received quantity must be greater than zero.',
            'quantity.decimal' =>
                'Quantity can have up to 3 decimal places.',
            'unit_cost.required' =>
                'Please enter the supplier unit cost.',
            'unit_cost.gt' =>
                'Unit cost must be greater than zero.',
            'unit_cost.decimal' =>
                'Unit cost can have up to 2 decimal places.',
        ]);

        DB::transaction(function () use ($validated) {
            $product = Product::query()
                ->whereKey($validated['product_id'])
                ->lockForUpdate()
                ->firstOrFail();

            if (
                $product->archived_at !== null ||
                !$product->is_active
            ) {
                throw ValidationException::withMessages([
                    'product_id' =>
                        'This product is not available for Stock In.',
                ]);
            }

            $incomingUnitCost = BigDecimal::of(
                (string) $validated['unit_cost']
            )->toScale(2);

            $sellingPrice = BigDecimal::of(
                (string) $product->price
            );

            if ($incomingUnitCost->isGreaterThan($sellingPrice)) {
                throw ValidationException::withMessages([
                    'unit_cost' =>
                        'Supplier unit cost cannot exceed the product selling price of ₱' .
                        number_format(
                            (float) (string) $sellingPrice,
                            2
                        ) .
                        '. Please update the product selling price first.',
                ]);
            }

            if (
                isset($validated['supplier_id']) &&
                $validated['supplier_id'] !== null
            ) {
                $supplier = Supplier::query()
                    ->whereKey($validated['supplier_id'])
                    ->first();

                if (!$supplier || !$supplier->is_active) {
                    throw ValidationException::withMessages([
                        'supplier_id' =>
                            'Please select an active supplier.',
                    ]);
                }
            }

            $incomingQuantity = BigDecimal::of(
                (string) $validated['quantity']
            )->toScale(3);

            $quantityBefore = BigDecimal::of(
                (string) $product->quantity
            )->toScale(3);

            $quantityAfter = $quantityBefore->plus(
                $incomingQuantity
            );

            if (
                $quantityAfter->isGreaterThan(
                    '999999999.999'
                )
            ) {
                throw ValidationException::withMessages([
                    'quantity' =>
                        'Stock In would exceed the maximum inventory quantity.',
                ]);
            }

            $costing = $this->inventoryCostingService
                ->calculateStockIn(
                    (string) $quantityBefore,
                    $product->average_cost,
                    (string) $incomingQuantity,
                    (string) $incomingUnitCost
                );

            if (
                BigDecimal::of($costing['total_cost'])
                    ->isGreaterThan('9999999999999999.99')
            ) {
                throw ValidationException::withMessages([
                    'quantity' =>
                        'The total stock cost exceeds the maximum supported amount.',
                ]);
            }

            $referenceNumber = trim(
                (string) (
                    $validated['reference_number'] ?? ''
                )
            );

            if (
                $referenceNumber !== '' &&
                StockInReceipt::query()
                    ->where('reference_number', $referenceNumber)
                    ->exists()
            ) {
                throw ValidationException::withMessages([
                    'reference_number' =>
                        'This reference number is already in use.',
                ]);
            }

            $movement = new StockMovement();

            $movement->product_id = $product->id;
            $movement->user_id = auth()->id();
            $movement->type = 'stock_in';

            $movement->quantity_change =
                $costing['quantity_change'];

            $movement->quantity_before =
                $costing['quantity_before'];

            $movement->quantity_after =
                $costing['quantity_after'];

            $movement->unit_cost =
                $costing['unit_cost'];

            $movement->total_cost =
                $costing['total_cost'];

            $movement->average_cost_before =
                $costing['average_cost_before'];

            $movement->average_cost_after =
                $costing['average_cost_after'];

            $movement->reason =
                $validated['notes'] ?? null;

            $movement->save();

            if ($referenceNumber === '') {
                $referenceNumber =
                    'SI-' .
                    now()->format('YmdHis') .
                    '-' .
                    $movement->id;
            }

            $receipt = new StockInReceipt();

            $receipt->stock_movement_id =
                $movement->id;

            $receipt->supplier_id =
                $validated['supplier_id'] ?? null;

            $receipt->reference_number =
                $referenceNumber;

            $receipt->received_at =
                $validated['received_at'];

            $receipt->unit_cost =
                (string) $incomingUnitCost;

            $receipt->total_cost =
                $costing['total_cost'];

            $receipt->save();

            $movement->reference_type = 'stock_in_receipt';
            $movement->reference_id = $receipt->id;
            $movement->save();

            $product->quantity =
                $costing['quantity_after'];

            $product->average_cost =
                $costing['average_cost_after'];

            $product->save();
        }, 3);

        return redirect()
            ->route('inventory.stock-in.index')
            ->with(
                'success',
                'Stock In recorded successfully.'
            );
    }
}