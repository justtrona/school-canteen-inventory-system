<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class CapitalController extends Controller
{
    private function capitalQuery(): Builder
    {
        $purchases = DB::table('stock_movements as sm')
            ->leftJoin(
                'stock_in_receipts as sir',
                'sm.id',
                '=',
                'sir.stock_movement_id'
            )
            ->whereIn('sm.type', ['stock_in', 'in'])
            ->groupBy('sm.product_id')
            ->select('sm.product_id')
            ->selectRaw('COUNT(*) as purchase_count')
            ->selectRaw('
                SUM(sm.quantity_change)
                as purchased_quantity
            ')
            ->selectRaw('
                SUM(sir.total_cost)
                as purchase_cost
            ')
            ->selectRaw('
                SUM(
                    CASE
                        WHEN sir.id IS NULL
                            OR sir.unit_cost IS NULL
                            OR sir.total_cost IS NULL
                        THEN 1
                        ELSE 0
                    END
                ) as missing_purchase_costs
            ');

        $deductions = DB::table('stock_movements')
            ->whereIn('type', ['sale', 'stock_out'])
            ->groupBy('product_id')
            ->select('product_id')
            ->selectRaw("
                SUM(
                    CASE
                        WHEN type = 'sale'
                        THEN ABS(quantity_change)
                        ELSE 0
                    END
                ) as sold_quantity
            ")
            ->selectRaw("
                SUM(
                    CASE
                        WHEN type = 'stock_out'
                        THEN ABS(quantity_change)
                        ELSE 0
                    END
                ) as stock_out_quantity
            ")
            ->selectRaw("
                SUM(
                    CASE
                        WHEN type = 'sale'
                        THEN total_cost
                        ELSE 0
                    END
                ) as sold_inventory_cost
            ")
            ->selectRaw("
                SUM(
                    CASE
                        WHEN type = 'stock_out'
                        THEN total_cost
                        ELSE 0
                    END
                ) as stock_out_cost
            ")
            ->selectRaw("
                SUM(
                    CASE
                        WHEN type = 'sale'
                            AND total_cost IS NULL
                        THEN 1
                        ELSE 0
                    END
                ) as missing_sale_costs
            ")
            ->selectRaw("
                SUM(
                    CASE
                        WHEN type = 'stock_out'
                            AND total_cost IS NULL
                        THEN 1
                        ELSE 0
                    END
                ) as missing_stock_out_costs
            ");

        $latestPurchaseCost = DB::table(
            'stock_in_receipts as latest_receipt'
        )
            ->join(
                'stock_movements as latest_movement',
                'latest_receipt.stock_movement_id',
                '=',
                'latest_movement.id'
            )
            ->whereColumn(
                'latest_movement.product_id',
                'p.id'
            )
            ->whereIn(
                'latest_movement.type',
                ['stock_in', 'in']
            )
            ->orderByDesc('latest_receipt.received_at')
            ->orderByDesc('latest_receipt.id')
            ->limit(1)
            ->select('latest_receipt.unit_cost');

        $baseQuery = DB::table('products as p')
            ->leftJoin(
                'categories as c',
                'p.category_id',
                '=',
                'c.id'
            )
            ->leftJoinSub(
                $purchases,
                'purchases',
                'purchases.product_id',
                '=',
                'p.id'
            )
            ->leftJoinSub(
                $deductions,
                'deductions',
                'deductions.product_id',
                '=',
                'p.id'
            )
            ->select([
                'p.id',
                'p.sku',
                'p.name',
                'p.category_id',
                'p.image_path',
                'p.price',
                'p.quantity',
                'p.average_cost',
                'p.unit_of_measure',
                'p.is_active',
                'p.archived_at',
                'c.name as category_name',
            ])
            ->selectSub(
                $latestPurchaseCost,
                'latest_purchase_cost'
            )
            ->selectRaw('
                COALESCE(purchases.purchase_count, 0)
                as purchase_count
            ')
            ->selectRaw('
                COALESCE(purchases.purchased_quantity, 0)
                as purchased_quantity
            ')
            ->selectRaw('
                COALESCE(purchases.missing_purchase_costs, 0)
                as missing_purchase_costs
            ')
            ->selectRaw('
                CASE
                    WHEN COALESCE(
                        purchases.missing_purchase_costs, 0
                    ) > 0
                    THEN NULL
                    ELSE COALESCE(
                        purchases.purchase_cost, 0
                    )
                END as total_purchase_cost
            ')
            ->selectRaw('
                COALESCE(deductions.sold_quantity, 0)
                as sold_quantity
            ')
            ->selectRaw('
                COALESCE(deductions.stock_out_quantity, 0)
                as stock_out_quantity
            ')
            ->selectRaw('
                COALESCE(deductions.missing_sale_costs, 0)
                as missing_sale_costs
            ')
            ->selectRaw('
                COALESCE(deductions.missing_stock_out_costs, 0)
                as missing_stock_out_costs
            ')
            ->selectRaw('
                CASE
                    WHEN COALESCE(
                        deductions.missing_sale_costs, 0
                    ) > 0
                    THEN NULL
                    ELSE COALESCE(
                        deductions.sold_inventory_cost, 0
                    )
                END as sold_inventory_cost
            ')
            ->selectRaw('
                CASE
                    WHEN COALESCE(
                        deductions.missing_stock_out_costs, 0
                    ) > 0
                    THEN NULL
                    ELSE COALESCE(
                        deductions.stock_out_cost, 0
                    )
                END as stock_out_cost
            ')
            ->selectRaw('
                CASE
                    WHEN p.quantity = 0
                    THEN 0
                    WHEN p.average_cost IS NULL
                    THEN NULL
                    ELSE ROUND(
                        p.quantity * p.average_cost,
                        2
                    )
                END as inventory_value
            ')
            ->selectRaw('
                CASE
                    WHEN p.quantity > 0
                        AND p.average_cost IS NULL
                    THEN 1
                    ELSE 0
                END as missing_inventory_costs
            ')
            ->selectRaw('
                ROUND(
                    p.quantity * p.price,
                    2
                ) as potential_sales_value
            ')
            ->selectRaw('
                CASE
                    WHEN p.quantity = 0
                    THEN 0
                    WHEN p.average_cost IS NULL
                    THEN NULL
                    ELSE ROUND(
                        ROUND(p.quantity * p.price, 2)
                        -
                        ROUND(p.quantity * p.average_cost, 2),
                        2
                    )
                END as potential_gross_profit
            ')
            ->selectRaw('
                CASE
                    WHEN p.average_cost IS NULL
                    THEN NULL
                    ELSE ROUND(
                        p.price - p.average_cost,
                        6
                    )
                END as potential_profit_per_unit
            ')
            ->selectRaw('
                CASE
                    WHEN p.price <= 0
                        OR p.average_cost IS NULL
                    THEN NULL
                    ELSE ROUND(
                        (
                            (p.price - p.average_cost)
                            / p.price
                        ) * 100,
                        2
                    )
                END as potential_profit_margin
            ');

        $allocationQuery = DB::query()
            ->fromSub($baseQuery, 'base')
            ->select('base.*')
            ->selectRaw('
                CASE
                    WHEN inventory_value IS NULL
                        OR sold_inventory_cost IS NULL
                        OR stock_out_cost IS NULL
                    THEN NULL
                    ELSE ROUND(
                        inventory_value
                        + sold_inventory_cost
                        + stock_out_cost,
                        2
                    )
                END as total_allocated_capital
            ')
            ->selectRaw('
                ROUND(
                    purchased_quantity
                    - sold_quantity
                    - stock_out_quantity,
                    3
                ) as expected_quantity
            ')
            ->selectRaw('
                ROUND(
                    purchased_quantity
                    - sold_quantity
                    - stock_out_quantity
                    - quantity,
                    3
                ) as quantity_difference
            ');

        $reconciliationQuery = DB::query()
            ->fromSub(
                $allocationQuery,
                'allocation'
            )
            ->select('allocation.*')
            ->selectRaw('
                CASE
                    WHEN total_purchase_cost IS NULL
                        OR total_allocated_capital IS NULL
                    THEN NULL
                    ELSE ROUND(
                        total_purchase_cost
                        - total_allocated_capital,
                        2
                    )
                END as reconciliation_difference
            ');

        return DB::query()
            ->fromSub(
                $reconciliationQuery,
                'p'
            )
            ->select('p.*')
            ->selectRaw("
                CASE
                    WHEN reconciliation_difference IS NULL
                    THEN 'incomplete'

                    WHEN reconciliation_difference <> 0
                        OR quantity_difference <> 0
                    THEN 'unreconciled'

                    ELSE 'reconciled'
                END as reconciliation_status
            ");
    }

    private function getSummary(): array
    {
        $summary = DB::query()
            ->fromSub(
                $this->capitalQuery(),
                'capital'
            )
            ->selectRaw('
                COUNT(*) as total_products
            ')
            ->selectRaw('
                COALESCE(
                    SUM(
                        CASE
                            WHEN purchase_count > 0
                            THEN 1
                            ELSE 0
                        END
                    ),
                    0
                ) as products_with_purchases
            ')
            ->selectRaw('
                CASE
                    WHEN COUNT(*) = COUNT(total_purchase_cost)
                    THEN COALESCE(
                        SUM(total_purchase_cost),
                        0
                    )
                    ELSE NULL
                END as total_purchase_cost
            ')
            ->selectRaw('
                CASE
                    WHEN COUNT(*) = COUNT(inventory_value)
                    THEN COALESCE(
                        SUM(inventory_value),
                        0
                    )
                    ELSE NULL
                END as inventory_value
            ')
            ->selectRaw('
                CASE
                    WHEN COUNT(*) = COUNT(sold_inventory_cost)
                    THEN COALESCE(
                        SUM(sold_inventory_cost),
                        0
                    )
                    ELSE NULL
                END as sold_inventory_cost
            ')
            ->selectRaw('
                CASE
                    WHEN COUNT(*) = COUNT(stock_out_cost)
                    THEN COALESCE(
                        SUM(stock_out_cost),
                        0
                    )
                    ELSE NULL
                END as stock_out_cost
            ')
            ->selectRaw('
                COALESCE(
                    SUM(potential_sales_value),
                    0
                ) as potential_sales_value
            ')
            ->selectRaw('
                CASE
                    WHEN COUNT(*) = COUNT(potential_gross_profit)
                    THEN COALESCE(
                        SUM(potential_gross_profit),
                        0
                    )
                    ELSE NULL
                END as potential_gross_profit
            ')
            ->selectRaw('
                CASE
                    WHEN COUNT(*) = COUNT(total_allocated_capital)
                    THEN COALESCE(
                        SUM(total_allocated_capital),
                        0
                    )
                    ELSE NULL
                END as total_allocated_capital
            ')
            ->selectRaw('
                COALESCE(
                    SUM(missing_purchase_costs),
                    0
                ) as missing_purchase_costs
            ')
            ->selectRaw('
                COALESCE(
                    SUM(missing_sale_costs),
                    0
                ) as missing_sale_costs
            ')
            ->selectRaw('
                COALESCE(
                    SUM(missing_stock_out_costs),
                    0
                ) as missing_stock_out_costs
            ')
            ->selectRaw('
                COALESCE(
                    SUM(missing_inventory_costs),
                    0
                ) as missing_inventory_costs
            ')
            ->selectRaw('
                CASE
                    WHEN COUNT(*) = COUNT(reconciliation_difference)
                    THEN COALESCE(
                        SUM(reconciliation_difference),
                        0
                    )
                    ELSE NULL
                END as reconciliation_difference
            ')
            ->selectRaw("
                COALESCE(
                    SUM(
                        CASE
                            WHEN reconciliation_status = 'reconciled'
                            THEN 1
                            ELSE 0
                        END
                    ),
                    0
                ) as reconciled_products
            ")
            ->selectRaw("
                COALESCE(
                    SUM(
                        CASE
                            WHEN reconciliation_status = 'unreconciled'
                            THEN 1
                            ELSE 0
                        END
                    ),
                    0
                ) as unreconciled_products
            ")
            ->selectRaw("
                COALESCE(
                    SUM(
                        CASE
                            WHEN reconciliation_status = 'incomplete'
                            THEN 1
                            ELSE 0
                        END
                    ),
                    0
                ) as incomplete_products
            ")
            ->selectRaw('
                COALESCE(
                    SUM(
                        CASE
                            WHEN quantity_difference <> 0
                            THEN 1
                            ELSE 0
                        END
                    ),
                    0
                ) as quantity_mismatch_products
            ')
            ->selectRaw('
                CASE
                    WHEN COUNT(*) = COUNT(reconciliation_difference)
                    THEN COALESCE(
                        SUM(ABS(reconciliation_difference)),
                        0
                    )
                    ELSE NULL
                END as absolute_reconciliation_difference
            ')
            ->first();

        $unreconciledProducts = (int)
            $summary->unreconciled_products;

        $incompleteProducts = (int)
            $summary->incomplete_products;

        $quantityMismatchProducts = (int)
            $summary->quantity_mismatch_products;

        $reconciliationStatus = match (true) {
            $incompleteProducts > 0 =>
                'incomplete',

            $unreconciledProducts > 0 ||
            $quantityMismatchProducts > 0 =>
                'unreconciled',

            default =>
                'reconciled',
        };

        return [
            'totalProducts' =>
                (int) $summary->total_products,

            'productsWithPurchases' =>
                (int) $summary->products_with_purchases,

            'totalPurchaseCost' =>
                $summary->total_purchase_cost,

            'inventoryValue' =>
                $summary->inventory_value,

            'soldInventoryCost' =>
                $summary->sold_inventory_cost,

            'stockOutCost' =>
                $summary->stock_out_cost,

            'potentialSalesValue' =>
                $summary->potential_sales_value,

            'potentialGrossProfit' =>
                $summary->potential_gross_profit,

            'totalAllocatedCapital' =>
                $summary->total_allocated_capital,

            'missingPurchaseCosts' =>
                (int) $summary->missing_purchase_costs,

            'missingSaleCosts' =>
                (int) $summary->missing_sale_costs,

            'missingStockOutCosts' =>
                (int) $summary->missing_stock_out_costs,

            'missingInventoryCosts' =>
                (int) $summary->missing_inventory_costs,

            'reconciliationDifference' =>
                $summary->reconciliation_difference,

            'absoluteReconciliationDifference' =>
                $summary->absolute_reconciliation_difference,

            'reconciledProducts' =>
                (int) $summary->reconciled_products,

            'unreconciledProducts' =>
                $unreconciledProducts,

            'incompleteProducts' =>
                $incompleteProducts,

            'quantityMismatchProducts' =>
                $quantityMismatchProducts,

            'reconciliationStatus' =>
                $reconciliationStatus,
        ];
    }

    public function index(Request $request): Response
    {
        $validated = $request->validate([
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

            'status' => [
                'nullable',
                'string',
                'in:all,in_stock,out_of_stock,active,inactive,archived',
            ],

            'page' => [
                'nullable',
                'integer',
                'min:1',
            ],
        ]);

        $search = trim(
            (string) ($validated['search'] ?? '')
        );

        $categoryId =
            $validated['category_id'] ?? null;

        $status =
            $validated['status'] ?? 'all';

        $products = $this->capitalQuery()
            ->when(
                $search !== '',
                function ($query) use ($search) {
                    $query->where(
                        function ($query) use ($search) {
                            $query
                                ->where(
                                    'p.name',
                                    'like',
                                    "%{$search}%"
                                )
                                ->orWhere(
                                    'p.sku',
                                    'like',
                                    "%{$search}%"
                                );
                        }
                    );
                }
            )
            ->when(
                $categoryId !== null,
                fn ($query) => $query->where(
                    'p.category_id',
                    $categoryId
                )
            )
            ->when(
                $status === 'in_stock',
                fn ($query) => $query->where(
                    'p.quantity',
                    '>',
                    0
                )
            )
            ->when(
                $status === 'out_of_stock',
                fn ($query) => $query->where(
                    'p.quantity',
                    '=',
                    0
                )
            )
            ->when(
                $status === 'active',
                fn ($query) => $query
                    ->where('p.is_active', true)
                    ->whereNull('p.archived_at')
            )
            ->when(
                $status === 'inactive',
                fn ($query) => $query
                    ->where('p.is_active', false)
                    ->whereNull('p.archived_at')
            )
            ->when(
                $status === 'archived',
                fn ($query) => $query->whereNotNull(
                    'p.archived_at'
                )
            )
            ->orderBy('p.name')
            ->orderBy('p.id')
            ->paginate(10)
            ->withQueryString();

        $categories = Category::query()
            ->orderBy('name')
            ->get([
                'id',
                'name',
            ]);

        return Inertia::render(
            'Operations/Capital/Index',
            [
                'summary' => $this->getSummary(),

                'products' => $products,

                'categories' => $categories,

                'filters' => [
                    'search' => $search,
                    'category_id' => $categoryId,
                    'status' => $status,
                ],
            ]
        );
    }

    public function show(
        Request $request,
        Product $product
    ): JsonResponse {
        $request->validate([
            'purchase_page' => [
                'nullable',
                'integer',
                'min:1',
            ],
        ]);

        $details = $this->capitalQuery()
            ->where('p.id', $product->id)
            ->first();

        abort_if(!$details, 404);

        $purchases = DB::table('stock_movements as sm')
            ->leftJoin(
                'stock_in_receipts as sir',
                'sm.id',
                '=',
                'sir.stock_movement_id'
            )
            ->leftJoin(
                'suppliers as s',
                'sir.supplier_id',
                '=',
                's.id'
            )
            ->leftJoin(
                'users as u',
                'sm.user_id',
                '=',
                'u.id'
            )
            ->where(
                'sm.product_id',
                $product->id
            )
            ->whereIn(
                'sm.type',
                ['stock_in', 'in']
            )
            ->select([
                'sm.id as movement_id',
                'sir.id as receipt_id',
                'sir.reference_number',
                'sir.received_at',
                'sir.unit_cost',
                'sir.total_cost',
                'sm.quantity_change as quantity',
                'sm.quantity_before',
                'sm.quantity_after',
                'sm.average_cost_before',
                'sm.average_cost_after',
                'sm.created_at',
                's.name as supplier_name',
                'u.name as received_by',
            ])
            ->orderByDesc('sm.id')
            ->paginate(
                10,
                ['*'],
                'purchase_page'
            )
            ->withQueryString();

        return response()->json([
            'product' => $details,
            'purchases' => $purchases,
        ]);
    }
}