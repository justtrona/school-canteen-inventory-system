<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Supplier;
use Brick\Math\BigDecimal;
use Brick\Math\RoundingMode;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class InventoryReportController extends Controller
{
    private const TIMEZONE = 'Asia/Manila';

    private const PER_PAGE = 10;

    private const REPORT_TYPES = [
        'overview',
        'stock-in',
        'stock-out',
        'stock-movements',
        'stock-alerts',
    ];

    private const STOCK_STATUSES = [
        'in-stock',
        'low-stock',
        'out-of-stock',
        'archived',
    ];

    private const MOVEMENT_TYPES = [
        'stock_in',
        'stock_out',
        'sale',
    ];

    public function index(Request $request)
    {
        $validated = $request->validate([
            'report' => [
                'nullable',
                Rule::in(self::REPORT_TYPES),
            ],
            'search' => [
                'nullable',
                'string',
                'max:100',
            ],
            'category_id' => [
                'nullable',
                'integer',
                'exists:categories,id',
            ],
            'supplier_id' => [
                'nullable',
                'integer',
                'exists:suppliers,id',
            ],
            'status' => [
                'nullable',
                Rule::in(self::STOCK_STATUSES),
            ],
            'movement_type' => [
                'nullable',
                Rule::in(self::MOVEMENT_TYPES),
            ],
            'date_from' => [
                'nullable',
                'date_format:Y-m-d',
            ],
            'date_to' => [
                'nullable',
                'date_format:Y-m-d',
                Rule::when(
                    $request->filled('date_from'),
                    ['after_or_equal:date_from']
                ),
            ],
            'page' => [
                'nullable',
                'integer',
                'min:1',
            ],
        ]);

        $report = $validated['report'] ?? 'overview';

        $filters = [
            'report' => $report,
            'search' => trim($validated['search'] ?? ''),
            'category_id' => $validated['category_id'] ?? '',
            'supplier_id' => $validated['supplier_id'] ?? '',
            'status' => $validated['status'] ?? '',
            'movement_type' => $validated['movement_type'] ?? '',
            'date_from' => $validated['date_from'] ?? '',
            'date_to' => $validated['date_to'] ?? '',
        ];

        $categories = Category::query()
            ->select('id', 'name')
            ->orderBy('name')
            ->get();

        $suppliers = Supplier::query()
            ->select('id', 'name')
            ->orderBy('name')
            ->get();

        $summary = $this->getInventorySummary();

        $reportData = match ($report) {
            'stock-in' => $this->getStockInReport($filters),
            'stock-out' => $this->getStockOutReport($filters),
            'stock-movements' => $this->getStockMovementReport($filters),
            'stock-alerts' => $this->getStockAlertsReport($filters),
            default => $this->getOverviewReport($filters),
        };

        $now = CarbonImmutable::now(self::TIMEZONE);

        return Inertia::render('Reports/Inventory/Index', [
            'summary' => $summary,

            'report' => $report,

            'reportSummary' => $reportData['summary'],

            'records' => $reportData['records'],

            'categories' => $categories,

            'suppliers' => $suppliers,

            'filters' => $filters,

            'reportOptions' => [
                [
                    'value' => 'overview',
                    'label' => 'Overview',
                ],
                [
                    'value' => 'stock-in',
                    'label' => 'Stock In',
                ],
                [
                    'value' => 'stock-out',
                    'label' => 'Stock Out',
                ],
                [
                    'value' => 'stock-movements',
                    'label' => 'Stock Movements',
                ],
                [
                    'value' => 'stock-alerts',
                    'label' => 'Stock Alerts',
                ],
            ],

            'statusOptions' => [
                [
                    'value' => 'in-stock',
                    'label' => 'In Stock',
                ],
                [
                    'value' => 'low-stock',
                    'label' => 'Low Stock',
                ],
                [
                    'value' => 'out-of-stock',
                    'label' => 'Out of Stock',
                ],
                [
                    'value' => 'archived',
                    'label' => 'Archived',
                ],
            ],

            'movementOptions' => [
                [
                    'value' => 'stock_in',
                    'label' => 'Stock In',
                ],
                [
                    'value' => 'stock_out',
                    'label' => 'Stock Out',
                ],
                [
                    'value' => 'sale',
                    'label' => 'Sale',
                ],
            ],

            'reportingDate' => [
                'today' => $now->toDateString(),
                'generatedAt' => $now->toIso8601String(),
                'timezone' => self::TIMEZONE,
            ],
        ]);
    }

    private function getInventorySummary(): array
    {
        $query = DB::table('products')
            ->select([
                'id',
                'quantity',
                'unit_of_measure',
                'average_cost',
                'reorder_level',
                'price',
                'archived_at',
            ]);

        return $this->getProductReportSummary($query);
    }

    private function getOverviewReport(array $filters): array
    {
        $query = $this->getProductQuery();

        $this->applyProductFilters($query, $filters);

        $summary = $this->getProductReportSummary(
            clone $query
        );

        $records = $query
            ->orderBy('products.name')
            ->orderBy('products.id')
            ->paginate(self::PER_PAGE)
            ->withQueryString()
            ->through(
                fn ($product) =>
                    $this->formatProductRecord($product)
            );

        return [
            'summary' => $summary,
            'records' => $records,
        ];
    }

    private function getStockInReport(array $filters): array
    {
        $query = DB::table('stock_in_receipts as receipts')
            ->join(
                'stock_movements as movements',
                'movements.id',
                '=',
                'receipts.stock_movement_id'
            )
            ->leftJoin(
                'products',
                'products.id',
                '=',
                'movements.product_id'
            )
            ->leftJoin(
                'categories',
                'categories.id',
                '=',
                'products.category_id'
            )
            ->leftJoin(
                'suppliers',
                'suppliers.id',
                '=',
                'receipts.supplier_id'
            )
            ->leftJoin(
                'users',
                'users.id',
                '=',
                'movements.user_id'
            );

        $this->applyMovementProductFilters(
            $query,
            $filters
        );

        if ($filters['supplier_id'] !== '') {
            $query->where(
                'receipts.supplier_id',
                $filters['supplier_id']
            );
        }

        if ($filters['search'] !== '') {
            $search = '%' . $filters['search'] . '%';

            $query->where(function ($subQuery) use ($search) {
                $subQuery
                    ->where('products.name', 'like', $search)
                    ->orWhere('products.sku', 'like', $search)
                    ->orWhere('categories.name', 'like', $search)
                    ->orWhere('suppliers.name', 'like', $search)
                    ->orWhere(
                        'receipts.reference_number',
                        'like',
                        $search
                    )
                    ->orWhere(
                        'movements.reason',
                        'like',
                        $search
                    )
                    ->orWhere('users.name', 'like', $search);
            });
        }

        $this->applyDateFilters(
            $query,
            'receipts.received_at',
            $filters,
            true
        );

        $summary = $this->getStockInSummary(
            clone $query
        );

        $records = $query
            ->select([
                'receipts.id',
                'receipts.reference_number',
                'receipts.received_at',
                'receipts.unit_cost',
                'receipts.total_cost',

                'movements.product_id',
                'movements.quantity_change',
                'movements.quantity_before',
                'movements.quantity_after',
                'movements.average_cost_before',
                'movements.average_cost_after',
                'movements.reason',

                'products.name as product_name',
                'products.sku as product_sku',
                'products.image_path',
                'products.unit_of_measure',

                'categories.name as category_name',
                'suppliers.name as supplier_name',
                'users.name as processed_by',
            ])
            ->orderByDesc('receipts.received_at')
            ->orderByDesc('receipts.id')
            ->paginate(self::PER_PAGE)
            ->withQueryString()
            ->through(function ($receipt) {
                return [
                    'id' => $receipt->id,

                    'reference_number' =>
                        $receipt->reference_number,

                    'product_id' => $receipt->product_id,

                    'product_name' =>
                        $receipt->product_name
                        ?? 'Unavailable product',

                    'product_sku' => $receipt->product_sku,

                    'image_path' => $receipt->image_path,

                    'category_name' => $receipt->category_name,

                    'supplier_name' => $receipt->supplier_name,

                    'quantity' => $this->formatQuantity(
                        BigDecimal::of(
                            $receipt->quantity_change
                        )->abs()
                    ),

                    'unit_of_measure' =>
                        $receipt->unit_of_measure,

                    'quantity_before' =>
                        $this->formatQuantity(
                            $receipt->quantity_before
                        ),

                    'quantity_after' =>
                        $this->formatQuantity(
                            $receipt->quantity_after
                        ),

                    'unit_cost' => $this->nullableMoney(
                        $receipt->unit_cost
                    ),

                    'total_cost' => $this->nullableMoney(
                        $receipt->total_cost
                    ),

                    'average_cost_before' =>
                        $this->nullableUnitCost(
                            $receipt->average_cost_before
                        ),

                    'average_cost_after' =>
                        $this->nullableUnitCost(
                            $receipt->average_cost_after
                        ),

                    'has_complete_cost' =>
                        $receipt->unit_cost !== null &&
                        $receipt->total_cost !== null,

                    'reason' => $receipt->reason,

                    'processed_by' => $receipt->processed_by,

                    'received_at' => $receipt->received_at
                        ? CarbonImmutable::parse(
                            $receipt->received_at,
                            self::TIMEZONE
                        )->toDateString()
                        : null,
                ];
            });

        return [
            'summary' => $summary,
            'records' => $records,
        ];
    }

    private function getStockOutReport(array $filters): array
    {
        $query = $this->getMovementQuery()
            ->where('movements.type', 'stock_out');

        $this->applyMovementFilters(
            $query,
            $filters
        );

        return [
            'summary' => $this->getMovementSummary(
                clone $query
            ),

            'records' => $this->paginateMovements(
                $query
            ),
        ];
    }

    private function getStockMovementReport(
        array $filters
    ): array {
        $query = $this->getMovementQuery();

        $this->applyMovementFilters(
            $query,
            $filters
        );

        if ($filters['movement_type'] !== '') {
            $query->where(
                'movements.type',
                $filters['movement_type']
            );
        }

        return [
            'summary' => $this->getMovementSummary(
                clone $query
            ),

            'records' => $this->paginateMovements(
                $query
            ),
        ];
    }

    private function getStockAlertsReport(
        array $filters
    ): array {
        $query = $this->getProductQuery();

        $query
            ->whereNull('products.archived_at')
            ->where(function ($subQuery) {
                $subQuery
                    ->where('products.quantity', '<=', 0)
                    ->orWhere(function ($lowStockQuery) {
                        $lowStockQuery
                            ->where('products.quantity', '>', 0)
                            ->whereColumn(
                                'products.quantity',
                                '<=',
                                'products.reorder_level'
                            );
                    });
            });

        $alertFilters = $filters;

        if (!in_array(
            $alertFilters['status'],
            ['low-stock', 'out-of-stock'],
            true
        )) {
            $alertFilters['status'] = '';
        }

        $this->applyProductFilters(
            $query,
            $alertFilters
        );

        $summary = $this->getProductReportSummary(
            clone $query
        );

        $records = $query
            ->orderByRaw(
                'CASE WHEN products.quantity <= 0
                    THEN 0 ELSE 1 END'
            )
            ->orderBy('products.quantity')
            ->orderBy('products.name')
            ->orderBy('products.id')
            ->paginate(self::PER_PAGE)
            ->withQueryString()
            ->through(
                fn ($product) =>
                    $this->formatProductRecord($product)
            );

        return [
            'summary' => $summary,
            'records' => $records,
        ];
    }

    private function getProductQuery()
    {
        return DB::table('products')
            ->leftJoin(
                'categories',
                'categories.id',
                '=',
                'products.category_id'
            )
            ->select([
                'products.id',
                'products.name',
                'products.sku',
                'products.category_id',
                'products.quantity',
                'products.unit_of_measure',
                'products.reorder_level',
                'products.average_cost',
                'products.price',
                'products.archived_at',
                'products.image_path',

                'categories.name as category_name',
            ]);
    }

    private function getMovementQuery()
    {
        return DB::table('stock_movements as movements')
            ->leftJoin(
                'products',
                'products.id',
                '=',
                'movements.product_id'
            )
            ->leftJoin(
                'categories',
                'categories.id',
                '=',
                'products.category_id'
            )
            ->leftJoin(
                'users',
                'users.id',
                '=',
                'movements.user_id'
            );
    }

    private function applyProductFilters(
        $query,
        array $filters
    ): void {
        if ($filters['search'] !== '') {
            $search = '%' . $filters['search'] . '%';

            $query->where(function ($subQuery) use ($search) {
                $subQuery
                    ->where('products.name', 'like', $search)
                    ->orWhere('products.sku', 'like', $search)
                    ->orWhere('categories.name', 'like', $search);
            });
        }

        if ($filters['category_id'] !== '') {
            $query->where(
                'products.category_id',
                $filters['category_id']
            );
        }

        switch ($filters['status']) {
            case 'archived':
                $query->whereNotNull(
                    'products.archived_at'
                );
                break;

            case 'out-of-stock':
                $query
                    ->whereNull('products.archived_at')
                    ->where('products.quantity', '<=', 0);
                break;

            case 'low-stock':
                $query
                    ->whereNull('products.archived_at')
                    ->where('products.quantity', '>', 0)
                    ->whereColumn(
                        'products.quantity',
                        '<=',
                        'products.reorder_level'
                    );
                break;

            case 'in-stock':
                $query
                    ->whereNull('products.archived_at')
                    ->where('products.quantity', '>', 0)
                    ->whereRaw(
                        'products.quantity >
                        COALESCE(products.reorder_level, 0)'
                    );
                break;
        }
    }

    private function applyMovementProductFilters(
        $query,
        array $filters
    ): void {
        if ($filters['category_id'] !== '') {
            $query->where(
                'products.category_id',
                $filters['category_id']
            );
        }
    }

    private function applyMovementFilters(
        $query,
        array $filters
    ): void {
        $this->applyMovementProductFilters(
            $query,
            $filters
        );

        if ($filters['search'] !== '') {
            $search = '%' . $filters['search'] . '%';

            $query->where(function ($subQuery) use ($search) {
                $subQuery
                    ->where('products.name', 'like', $search)
                    ->orWhere('products.sku', 'like', $search)
                    ->orWhere('categories.name', 'like', $search)
                    ->orWhere('movements.reason', 'like', $search)
                    ->orWhere('users.name', 'like', $search);
            });
        }

        $this->applyDateFilters(
            $query,
            'movements.created_at',
            $filters
        );
    }

    private function applyDateFilters(
        $query,
        string $column,
        array $filters,
        bool $dateOnly = false
    ): void {
        if ($dateOnly) {
            if ($filters['date_from'] !== '') {
                $query->whereDate(
                    $column,
                    '>=',
                    $filters['date_from']
                );
            }

            if ($filters['date_to'] !== '') {
                $query->whereDate(
                    $column,
                    '<=',
                    $filters['date_to']
                );
            }

            return;
        }

        if ($filters['date_from'] !== '') {
            $startDate = CarbonImmutable::parse(
                $filters['date_from'],
                self::TIMEZONE
            )
                ->startOfDay()
                ->utc();

            $query->where(
                $column,
                '>=',
                $startDate->toDateTimeString()
            );
        }

        if ($filters['date_to'] !== '') {
            $endDate = CarbonImmutable::parse(
                $filters['date_to'],
                self::TIMEZONE
            )
                ->addDay()
                ->startOfDay()
                ->utc();

            $query->where(
                $column,
                '<',
                $endDate->toDateTimeString()
            );
        }
    }

    private function getProductReportSummary($query): array
    {
        $products = $query->get();

        $inventoryValue = BigDecimal::zero();
        $potentialRevenue = BigDecimal::zero();

        $activeProducts = 0;
        $archivedProducts = 0;
        $stockedProducts = 0;
        $inStockProducts = 0;
        $lowStockProducts = 0;
        $outOfStockProducts = 0;
        $missingCostProducts = 0;

        $quantitiesByUnit = [];

        foreach ($products as $product) {
            $status = $this->resolveStockStatus(
                $product
            );

            if ($status === 'archived') {
                $archivedProducts++;
            } else {
                $activeProducts++;

                match ($status) {
                    'in-stock' => $inStockProducts++,
                    'low-stock' => $lowStockProducts++,
                    'out-of-stock' => $outOfStockProducts++,
                    default => null,
                };
            }

            $quantity = BigDecimal::of(
                $product->quantity ?? 0
            );

            if ($quantity->isLessThanOrEqualTo(0)) {
                continue;
            }

            $stockedProducts++;

            $unit = $product->unit_of_measure
                ?: 'unspecified';

            $quantitiesByUnit[$unit] = (
                $quantitiesByUnit[$unit]
                ?? BigDecimal::zero()
            )->plus($quantity);

            $potentialRevenue = $potentialRevenue->plus(
                $this->calculateStockValue(
                    $quantity,
                    $product->price ?? 0
                )
            );

            if ($product->average_cost === null) {
                $missingCostProducts++;
                continue;
            }

            $inventoryValue = $inventoryValue->plus(
                $this->calculateStockValue(
                    $quantity,
                    $product->average_cost
                )
            );
        }

        $hasCompleteCost = $missingCostProducts === 0;

        $stockQuantities = collect($quantitiesByUnit)
            ->map(function ($quantity, $unit) {
                return [
                    'unit' => $unit,
                    'quantity' => $this->formatQuantity(
                        $quantity
                    ),
                ];
            })
            ->values();

        return [
            'totalProducts' => $products->count(),

            'activeProducts' => $activeProducts,

            'archivedProducts' => $archivedProducts,

            'stockedProducts' => $stockedProducts,

            'inStockProducts' => $inStockProducts,

            'lowStockProducts' => $lowStockProducts,

            'outOfStockProducts' => $outOfStockProducts,

            'stockAlertProducts' =>
                $lowStockProducts + $outOfStockProducts,

            'stockQuantities' => $stockQuantities,

            'inventoryValue' => $hasCompleteCost
                ? $this->formatMoney($inventoryValue)
                : null,

            'knownInventoryValue' => $this->formatMoney(
                $inventoryValue
            ),

            'potentialRevenue' => $this->formatMoney(
                $potentialRevenue
            ),

            'potentialGrossProfit' => $hasCompleteCost
                ? $this->formatMoney(
                    $potentialRevenue->minus(
                        $inventoryValue
                    )
                )
                : null,

            'missingCostProducts' => $missingCostProducts,

            'hasCompleteCost' => $hasCompleteCost,
        ];
    }

    private function getStockInSummary($query): array
    {
        $totals = (clone $query)
            ->selectRaw('
                COUNT(receipts.id) as total_receipts,

                COUNT(DISTINCT movements.product_id)
                    as total_products,

                COUNT(DISTINCT receipts.supplier_id)
                    as total_suppliers,

                COALESCE(
                    SUM(receipts.total_cost),
                    0
                ) as total_cost,

                COALESCE(SUM(
                    CASE
                        WHEN receipts.unit_cost IS NULL
                        OR receipts.total_cost IS NULL
                        THEN 1 ELSE 0
                    END
                ), 0) as missing_cost_records
            ')
            ->first();

        $quantities = (clone $query)
            ->selectRaw('
                products.unit_of_measure as unit,

                SUM(
                    ABS(movements.quantity_change)
                ) as quantity
            ')
            ->groupBy('products.unit_of_measure')
            ->get()
            ->map(function ($record) {
                return [
                    'unit' => $record->unit
                        ?: 'unspecified',

                    'quantity' => $this->formatQuantity(
                        $record->quantity
                    ),
                ];
            })
            ->values();

        $missingCostRecords = (int)
            $totals->missing_cost_records;

        $hasCompleteCost = $missingCostRecords === 0;

        return [
            'totalReceipts' => (int)
                $totals->total_receipts,

            'totalProducts' => (int)
                $totals->total_products,

            'totalSuppliers' => (int)
                $totals->total_suppliers,

            'stockQuantities' => $quantities,

            'totalCost' => $hasCompleteCost
                ? $this->formatMoney(
                    $totals->total_cost
                )
                : null,

            'knownTotalCost' => $this->formatMoney(
                $totals->total_cost
            ),

            'missingCostRecords' => $missingCostRecords,

            'hasCompleteCost' => $hasCompleteCost,
        ];
    }

    private function getMovementSummary($query): array
    {
        $totals = (clone $query)
            ->selectRaw("
                COUNT(movements.id) as total_movements,

                COUNT(DISTINCT movements.product_id)
                    as total_products,

                COALESCE(SUM(
                    CASE
                        WHEN movements.quantity_change > 0
                        THEN 1 ELSE 0
                    END
                ), 0) as incoming_movements,

                COALESCE(SUM(
                    CASE
                        WHEN movements.quantity_change < 0
                        THEN 1 ELSE 0
                    END
                ), 0) as outgoing_movements,

                COALESCE(SUM(
                    CASE
                        WHEN movements.type = 'stock_in'
                        THEN 1 ELSE 0
                    END
                ), 0) as stock_in_movements,

                COALESCE(SUM(
                    CASE
                        WHEN movements.type = 'stock_out'
                        THEN 1 ELSE 0
                    END
                ), 0) as stock_out_movements,

                COALESCE(SUM(
                    CASE
                        WHEN movements.type = 'sale'
                        THEN 1 ELSE 0
                    END
                ), 0) as sale_movements,

                COALESCE(SUM(
                    CASE
                        WHEN movements.quantity_change > 0
                        THEN ABS(movements.total_cost)
                        ELSE 0
                    END
                ), 0) as incoming_cost,

                COALESCE(SUM(
                    CASE
                        WHEN movements.quantity_change < 0
                        THEN ABS(movements.total_cost)
                        ELSE 0
                    END
                ), 0) as outgoing_cost,

                COALESCE(SUM(
                    CASE
                        WHEN movements.type = 'stock_out'
                        THEN ABS(movements.total_cost)
                        ELSE 0
                    END
                ), 0) as stock_out_cost,

                COALESCE(SUM(
                    CASE
                        WHEN movements.type = 'sale'
                        THEN ABS(movements.total_cost)
                        ELSE 0
                    END
                ), 0) as sale_cost,

                COALESCE(SUM(
                    CASE
                        WHEN movements.quantity_change <> 0
                        AND (
                            movements.unit_cost IS NULL
                            OR movements.total_cost IS NULL
                        )
                        THEN 1 ELSE 0
                    END
                ), 0) as missing_cost_records
            ")
            ->first();

        $quantities = (clone $query)
            ->selectRaw('
                products.unit_of_measure as unit,

                COALESCE(SUM(
                    CASE
                        WHEN movements.quantity_change > 0
                        THEN movements.quantity_change
                        ELSE 0
                    END
                ), 0) as incoming_quantity,

                COALESCE(SUM(
                    CASE
                        WHEN movements.quantity_change < 0
                        THEN ABS(movements.quantity_change)
                        ELSE 0
                    END
                ), 0) as outgoing_quantity,

                COALESCE(
                    SUM(movements.quantity_change),
                    0
                ) as net_quantity
            ')
            ->groupBy('products.unit_of_measure')
            ->get()
            ->map(function ($record) {
                return [
                    'unit' => $record->unit
                        ?: 'unspecified',

                    'incomingQuantity' =>
                        $this->formatQuantity(
                            $record->incoming_quantity
                        ),

                    'outgoingQuantity' =>
                        $this->formatQuantity(
                            $record->outgoing_quantity
                        ),

                    'netQuantity' =>
                        $this->formatQuantity(
                            $record->net_quantity
                        ),
                ];
            })
            ->values();

        $missingCostRecords = (int)
            $totals->missing_cost_records;

        $hasCompleteCost = $missingCostRecords === 0;

        $incomingCost = BigDecimal::of(
            $totals->incoming_cost
        );

        $outgoingCost = BigDecimal::of(
            $totals->outgoing_cost
        );

        return [
            'totalMovements' => (int)
                $totals->total_movements,

            'totalProducts' => (int)
                $totals->total_products,

            'incomingMovements' => (int)
                $totals->incoming_movements,

            'outgoingMovements' => (int)
                $totals->outgoing_movements,

            'stockInMovements' => (int)
                $totals->stock_in_movements,

            'stockOutMovements' => (int)
                $totals->stock_out_movements,

            'saleMovements' => (int)
                $totals->sale_movements,

            'stockQuantities' => $quantities,

            'incomingCost' => $hasCompleteCost
                ? $this->formatMoney($incomingCost)
                : null,

            'outgoingCost' => $hasCompleteCost
                ? $this->formatMoney($outgoingCost)
                : null,

            'stockOutCost' => $hasCompleteCost
                ? $this->formatMoney(
                    $totals->stock_out_cost
                )
                : null,

            'saleCost' => $hasCompleteCost
                ? $this->formatMoney(
                    $totals->sale_cost
                )
                : null,

            'netInventoryCostChange' => $hasCompleteCost
                ? $this->formatMoney(
                    $incomingCost->minus(
                        $outgoingCost
                    )
                )
                : null,

            'knownIncomingCost' => $this->formatMoney(
                $incomingCost
            ),

            'knownOutgoingCost' => $this->formatMoney(
                $outgoingCost
            ),

            'missingCostRecords' => $missingCostRecords,

            'hasCompleteCost' => $hasCompleteCost,
        ];
    }

    private function paginateMovements($query)
    {
        return $query
            ->select([
                'movements.id',
                'movements.product_id',
                'movements.type',
                'movements.quantity_change',
                'movements.quantity_before',
                'movements.quantity_after',
                'movements.unit_cost',
                'movements.total_cost',
                'movements.average_cost_before',
                'movements.average_cost_after',
                'movements.reference_type',
                'movements.reference_id',
                'movements.reason',
                'movements.created_at',

                'products.name as product_name',
                'products.sku as product_sku',
                'products.image_path',
                'products.unit_of_measure',

                'categories.name as category_name',
                'users.name as processed_by',
            ])
            ->orderByDesc('movements.created_at')
            ->orderByDesc('movements.id')
            ->paginate(self::PER_PAGE)
            ->withQueryString()
            ->through(function ($movement) {
                $quantityChange = BigDecimal::of(
                    $movement->quantity_change
                );

                return [
                    'id' => $movement->id,

                    'product_id' => $movement->product_id,

                    'product_name' =>
                        $movement->product_name
                        ?? 'Unavailable product',

                    'product_sku' => $movement->product_sku,

                    'image_path' => $movement->image_path,

                    'category_name' => $movement->category_name,

                    'type' => $movement->type,

                    'type_label' => match ($movement->type) {
                        'stock_in', 'in' => 'Stock In',
                        'stock_out', 'out' => 'Stock Out',
                        'sale' => 'Sale',
                        default => ucfirst(
                            str_replace(
                                '_',
                                ' ',
                                $movement->type
                            )
                        ),
                    },

                    'direction' =>
                        $quantityChange->isGreaterThan(0)
                            ? 'incoming'
                            : (
                                $quantityChange->isLessThan(0)
                                    ? 'outgoing'
                                    : 'unchanged'
                            ),

                    'quantity' => $this->formatQuantity(
                        $quantityChange->abs()
                    ),

                    'quantity_change' =>
                        $this->formatQuantity(
                            $quantityChange
                        ),

                    'quantity_before' =>
                        $this->formatQuantity(
                            $movement->quantity_before
                        ),

                    'quantity_after' =>
                        $this->formatQuantity(
                            $movement->quantity_after
                        ),

                    'unit_of_measure' =>
                        $movement->unit_of_measure,

                    'unit_cost' => $this->nullableUnitCost(
                        $movement->unit_cost
                    ),

                    'total_cost' => $this->nullableMoney(
                        $movement->total_cost
                    ),

                    'average_cost_before' =>
                        $this->nullableUnitCost(
                            $movement->average_cost_before
                        ),

                    'average_cost_after' =>
                        $this->nullableUnitCost(
                            $movement->average_cost_after
                        ),

                    'has_complete_cost' =>
                        $quantityChange->isZero() ||
                        (
                            $movement->unit_cost !== null &&
                            $movement->total_cost !== null
                        ),

                    'reference_type' =>
                        $movement->reference_type,

                    'reference_id' =>
                        $movement->reference_id,

                    'reason' => $movement->reason,

                    'processed_by' =>
                        $movement->processed_by,

                    'created_at' => $this->formatDateTime(
                        $movement->created_at
                    ),
                ];
            });
    }

    private function formatProductRecord($product): array
    {
        $quantity = BigDecimal::of(
            $product->quantity ?? 0
        );

        $averageCost = $product->average_cost;

        $sellingPrice = BigDecimal::of(
            $product->price ?? 0
        );

        $reorderLevel = BigDecimal::of(
            $product->reorder_level ?? 0
        );

        $hasStock = $quantity->isGreaterThan(0);

        $hasCompleteCost =
            !$hasStock ||
            $averageCost !== null;

        $stockValue = !$hasStock
            ? BigDecimal::zero()
            : (
                $averageCost !== null
                    ? $this->calculateStockValue(
                        $quantity,
                        $averageCost
                    )
                    : null
            );

        $potentialRevenue = $hasStock
            ? $this->calculateStockValue(
                $quantity,
                $sellingPrice
            )
            : BigDecimal::zero();

        $potentialGrossProfit = $stockValue !== null
            ? $potentialRevenue->minus($stockValue)
            : null;

        $quantityToReorder = $quantity->isLessThan(
            $reorderLevel
        )
            ? $reorderLevel->minus($quantity)
            : BigDecimal::zero();

        $stockStatus = $this->resolveStockStatus(
            $product
        );

        return [
            'id' => $product->id,

            'name' => $product->name,

            'sku' => $product->sku,

            'category_id' => $product->category_id,

            'category_name' => $product->category_name,

            'image_path' => $product->image_path,

            'quantity' => $this->formatQuantity(
                $quantity
            ),

            'unit_of_measure' =>
                $product->unit_of_measure,

            'reorder_level' => $this->formatQuantity(
                $reorderLevel
            ),

            'quantity_to_reorder_level' =>
                $this->formatQuantity(
                    $quantityToReorder
                ),

            'average_cost' => $this->nullableUnitCost(
                $averageCost
            ),

            'selling_price' => $this->formatMoney(
                $sellingPrice
            ),

            'stock_value' => $stockValue !== null
                ? $this->formatMoney($stockValue)
                : null,

            'potential_revenue' => $this->formatMoney(
                $potentialRevenue
            ),

            'potential_gross_profit' =>
                $potentialGrossProfit !== null
                    ? $this->formatMoney(
                        $potentialGrossProfit
                    )
                    : null,

            'status' => $stockStatus,

            'status_label' => match ($stockStatus) {
                'archived' => 'Archived',
                'out-of-stock' => 'Out of Stock',
                'low-stock' => 'Low Stock',
                default => 'In Stock',
            },

            'is_archived' =>
                $product->archived_at !== null,

            'has_complete_cost' => $hasCompleteCost,
        ];
    }

    private function resolveStockStatus($product): string
    {
        if ($product->archived_at !== null) {
            return 'archived';
        }

        $quantity = BigDecimal::of(
            $product->quantity ?? 0
        );

        $reorderLevel = BigDecimal::of(
            $product->reorder_level ?? 0
        );

        if ($quantity->isLessThanOrEqualTo(0)) {
            return 'out-of-stock';
        }

        if ($quantity->isLessThanOrEqualTo(
            $reorderLevel
        )) {
            return 'low-stock';
        }

        return 'in-stock';
    }

    private function calculateStockValue(
        $quantity,
        $unitCost
    ): BigDecimal {
        return BigDecimal::of($quantity)
            ->multipliedBy(
                BigDecimal::of($unitCost)
            )
            ->toScale(
                2,
                RoundingMode::HalfUp
            );
    }

    private function formatMoney($value): string
    {
        return (string) BigDecimal::of(
            $value ?? 0
        )->toScale(
            2,
            RoundingMode::HalfUp
        );
    }

    private function nullableMoney($value): ?string
    {
        return $value === null
            ? null
            : $this->formatMoney($value);
    }

    private function nullableUnitCost($value): ?string
    {
        return $value === null
            ? null
            : (string) BigDecimal::of($value)
                ->toScale(
                    6,
                    RoundingMode::HalfUp
                );
    }

    private function formatQuantity($value): string
    {
        return (string) BigDecimal::of(
            $value ?? 0
        )->toScale(
            3,
            RoundingMode::HalfUp
        );
    }

    private function formatDateTime($value): ?string
    {
        if ($value === null) {
            return null;
        }

        return CarbonImmutable::parse(
            $value,
            'UTC'
        )
            ->setTimezone(self::TIMEZONE)
            ->toIso8601String();
    }
}