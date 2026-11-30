<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\OrderItem;
use Brick\Math\BigDecimal;
use Brick\Math\RoundingMode;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class SalesController extends Controller
{
    private const TIMEZONE = 'Asia/Manila';

    public function index(Request $request): Response
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'period' => [
                'nullable',
                'in:daily,weekly,monthly,yearly,custom,all',
            ],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'date_from' => ['nullable', 'date_format:Y-m-d'],
            'date_to' => [
                'nullable',
                'date_format:Y-m-d',
                'after_or_equal:date_from',
            ],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $search = trim($validated['search'] ?? '');

        $period = $this->resolvePeriod($validated);

        $salesQuery = Order::query()
            ->where('status', 'completed')
            ->whereNotNull('completed_at')
            ->whereHas('payments', function ($query) {
                $query->where('status', 'paid');
            });

        if ($period['start'] !== null) {
            $salesQuery->where(
                'completed_at',
                '>=',
                $period['start']
                    ->setTimezone('UTC')
                    ->format('Y-m-d H:i:s')
            );
        }

        if ($period['end'] !== null) {
            $salesQuery->where(
                'completed_at',
                '<',
                $period['end']
                    ->addDay()
                    ->startOfDay()
                    ->setTimezone('UTC')
                    ->format('Y-m-d H:i:s')
            );
        }

        $summary = $this->getSummary($salesQuery);

        $trend = $this->getSalesTrend(
            $salesQuery,
            $period
        );

        $productPerformance = $this->getProductPerformance(
            $salesQuery
        );

        $bestSellingProducts = collect($productPerformance)
            ->sortByDesc('quantitySold')
            ->take(5)
            ->values()
            ->all();

        $sales = (clone $salesQuery)
            ->with([
                'user:id,name',

                'payments' => function ($query) {
                    $query
                        ->where('status', 'paid')
                        ->select([
                            'id',
                            'order_id',
                            'payment_method',
                        ]);
                },
            ])
            ->withCount('items')
            ->withSum(
                'items as total_quantity',
                'quantity'
            )
            ->withSum(
                'items as total_inventory_cost',
                'total_cost'
            )
            ->withCount([
                'items as missing_cost_items' => function ($query) {
                    $query->where(function ($costQuery) {
                        $costQuery
                            ->whereNull('unit_cost')
                            ->orWhereNull('total_cost');
                    });
                },
            ])
            ->when($search !== '', function ($query) use ($search) {
                $query->where(
                    'transaction_number',
                    'like',
                    '%' . $search . '%'
                );
            })
            ->orderByDesc('completed_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString()
            ->through(function ($order) {
                $hasCompleteCost =
                    (int) $order->items_count > 0 &&
                    (int) $order->missing_cost_items === 0 &&
                    $order->total_inventory_cost !== null;

                $costOfGoodsSold = $hasCompleteCost
                    ? $this->money($order->total_inventory_cost)
                    : null;

                $grossProfit = $this->calculateGrossProfit(
                    $order->total_amount,
                    $costOfGoodsSold
                );

                return [
                    'id' => $order->id,

                    'transaction_number' =>
                        $order->transaction_number,

                    'cashier' =>
                        $order->user?->name ?? 'Unknown',

                    'items_count' =>
                        (int) $order->items_count,

                    'total_quantity' =>
                        (int) ($order->total_quantity ?? 0),

                    'payment_methods' =>
                        $order->payments
                            ->pluck('payment_method')
                            ->filter()
                            ->unique()
                            ->values()
                            ->all(),

                    'subtotal' =>
                        $this->money($order->subtotal),

                    'discount_amount' =>
                        $this->money($order->discount_amount),

                    'total_amount' =>
                        $this->money($order->total_amount),

                    'cost_of_goods_sold' =>
                        $costOfGoodsSold,

                    'gross_profit' =>
                        $grossProfit,

                    'gross_profit_margin' =>
                        $this->calculateProfitMargin(
                            $order->total_amount,
                            $grossProfit
                        ),

                    'has_complete_cost' =>
                        $hasCompleteCost,

                    'completed_at' =>
                        $order->completed_at
                            ?->copy()
                            ->setTimezone(self::TIMEZONE)
                            ->toIso8601String(),

                    'created_at' =>
                        $order->created_at
                            ?->copy()
                            ->setTimezone(self::TIMEZONE)
                            ->toIso8601String(),
                ];
            });

        return Inertia::render('Operations/Sales/Index', [
            'summary' => $summary,

            'sales' => $sales,

            'trend' => $trend,

            'productPerformance' => $productPerformance,

            'bestSellingProducts' => $bestSellingProducts,

            'filters' => [
                'search' => $search,

                'period' => $period['type'],

                'date' =>
                    $period['date']->toDateString(),

                'date_from' =>
                    $period['start']?->toDateString() ?? '',

                'date_to' =>
                    $period['end']?->toDateString() ?? '',
            ],

            'reportingPeriod' => [
                'type' => $period['type'],

                'label' => $period['label'],

                'date' =>
                    $period['date']->toDateString(),

                'startDate' =>
                    $period['start']?->toDateString(),

                'endDate' =>
                    $period['end']?->toDateString(),

                'previousDate' =>
                    $period['previous']?->toDateString(),

                'nextDate' =>
                    $period['next']?->toDateString(),

                'today' =>
                    CarbonImmutable::now(self::TIMEZONE)
                        ->toDateString(),

                'timezone' => self::TIMEZONE,
            ],

            'periodOptions' => [
                [
                    'value' => 'daily',
                    'label' => 'Daily',
                ],
                [
                    'value' => 'weekly',
                    'label' => 'Weekly',
                ],
                [
                    'value' => 'monthly',
                    'label' => 'Monthly',
                ],
                [
                    'value' => 'yearly',
                    'label' => 'Yearly',
                ],
                [
                    'value' => 'custom',
                    'label' => 'Custom Range',
                ],
                [
                    'value' => 'all',
                    'label' => 'All Time',
                ],
            ],
        ]);
    }

    private function resolvePeriod(array $filters): array
    {
        $today = CarbonImmutable::now(self::TIMEZONE)
            ->startOfDay();

        $type = $filters['period'] ?? null;

        if ($type === null) {
            $type =
                !empty($filters['date_from']) ||
                !empty($filters['date_to'])
                    ? 'custom'
                    : 'daily';
        }

        $date = !empty($filters['date'])
            ? CarbonImmutable::parse(
                $filters['date'],
                self::TIMEZONE
            )->startOfDay()
            : $today;

        $start = null;
        $end = null;
        $previous = null;
        $next = null;
        $label = '';

        switch ($type) {
            case 'daily':
                $start = $date->startOfDay();
                $end = $start;

                $previous = $date->subDay();
                $next = $date->addDay();

                $label = $date->format('F j, Y');

                break;

            case 'weekly':
                $start = $date->startOfWeek(
                    CarbonInterface::MONDAY
                )->startOfDay();

                $end = $start->addDays(6);

                $previous = $start->subWeek();
                $next = $start->addWeek();

                $label =
                    $start->format('M j, Y') .
                    ' - ' .
                    $end->format('M j, Y');

                break;

            case 'monthly':
                $start = $date->startOfMonth()
                    ->startOfDay();

                $end = $date->endOfMonth()
                    ->startOfDay();

                $previous = $start->subMonth();
                $next = $start->addMonth();

                $label = $date->format('F Y');

                break;

            case 'yearly':
                $start = $date->startOfYear()
                    ->startOfDay();

                $end = $date->endOfYear()
                    ->startOfDay();

                $previous = $start->subYear();
                $next = $start->addYear();

                $label = $date->format('Y');

                break;

            case 'custom':
                $start = !empty($filters['date_from'])
                    ? CarbonImmutable::parse(
                        $filters['date_from'],
                        self::TIMEZONE
                    )->startOfDay()
                    : null;

                $end = !empty($filters['date_to'])
                    ? CarbonImmutable::parse(
                        $filters['date_to'],
                        self::TIMEZONE
                    )->startOfDay()
                    : null;

                if ($start === null && $end === null) {
                    $start = $today;
                    $end = $today;
                }

                if (
                    $start !== null &&
                    $end !== null &&
                    $start->greaterThan($end)
                ) {
                    throw ValidationException::withMessages([
                        'date_to' =>
                            'The end date must be on or after the start date.',
                    ]);
                }

                if ($start !== null && $end !== null) {
                    $label =
                        $start->format('M j, Y') .
                        ' - ' .
                        $end->format('M j, Y');
                } elseif ($start !== null) {
                    $label =
                        'From ' .
                        $start->format('M j, Y');
                } else {
                    $label =
                        'Until ' .
                        $end->format('M j, Y');
                }

                $date = $start ?? $end ?? $today;

                break;

            case 'all':
                $label = 'All Time';

                break;
        }

        return [
            'type' => $type,
            'date' => $date,
            'start' => $start,
            'end' => $end,
            'previous' => $previous,
            'next' => $next,
            'label' => $label,
        ];
    }

    private function getFinancialQuery($salesQuery)
    {
        $eligibleOrders = (clone $salesQuery)
            ->select([
                'orders.id',
                'orders.subtotal',
                'orders.discount_amount',
                'orders.total_amount',
                'orders.completed_at',
            ]);

        $itemCosts = OrderItem::query()
            ->select('order_id')
            ->selectRaw(
                'COUNT(*) AS item_count'
            )
            ->selectRaw(
                'COALESCE(SUM(quantity), 0) AS quantity_sold'
            )
            ->selectRaw(
                'COALESCE(SUM(total_cost), 0) AS inventory_cost'
            )
            ->selectRaw(
                'SUM(
                    CASE
                        WHEN unit_cost IS NULL
                            OR total_cost IS NULL
                        THEN 1
                        ELSE 0
                    END
                ) AS missing_cost_items'
            )
            ->whereIn(
                'order_id',
                (clone $salesQuery)->select('orders.id')
            )
            ->groupBy('order_id');

        return DB::query()
            ->fromSub(
                $eligibleOrders,
                'sales_orders'
            )
            ->leftJoinSub(
                $itemCosts,
                'item_costs',
                function ($join) {
                    $join->on(
                        'item_costs.order_id',
                        '=',
                        'sales_orders.id'
                    );
                }
            );
    }

    private function getSummary($salesQuery): array
    {
        $summary = $this->getFinancialQuery($salesQuery)
            ->selectRaw(
                'COUNT(*) AS completed_sales'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(sales_orders.subtotal),
                    0
                ) AS gross_sales'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(sales_orders.discount_amount),
                    0
                ) AS total_discounts'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(sales_orders.total_amount),
                    0
                ) AS total_sales'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(item_costs.quantity_sold),
                    0
                ) AS items_sold'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(item_costs.inventory_cost),
                    0
                ) AS inventory_cost'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(item_costs.missing_cost_items),
                    0
                ) AS missing_cost_items'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(
                        CASE
                            WHEN item_costs.order_id IS NULL
                                OR item_costs.missing_cost_items > 0
                            THEN 1
                            ELSE 0
                        END
                    ),
                    0
                ) AS incomplete_cost_orders'
            )
            ->first();

        $totalSales = $this->money(
            $summary->total_sales
        );

        $completedSales = (int)
            $summary->completed_sales;

        $itemsSold = (int)
            $summary->items_sold;

        $missingCostItems = (int)
            $summary->missing_cost_items;

        $incompleteCostOrders = (int)
            $summary->incomplete_cost_orders;

        $hasCompleteCost =
            $incompleteCostOrders === 0;

        $costOfGoodsSold = $hasCompleteCost
            ? $this->money($summary->inventory_cost)
            : null;

        $grossProfit = $this->calculateGrossProfit(
            $totalSales,
            $costOfGoodsSold
        );

        $grossProfitMargin = $this->calculateProfitMargin(
            $totalSales,
            $grossProfit
        );

        $averageSale = $completedSales > 0
            ? (string) BigDecimal::of($totalSales)
                ->dividedBy(
                    $completedSales,
                    2,
                    RoundingMode::HalfUp
                )
            : '0.00';

        return [
            'totalSales' => $totalSales,

            'totalRevenue' => $totalSales,

            'grossSales' =>
                $this->money($summary->gross_sales),

            'totalDiscounts' =>
                $this->money($summary->total_discounts),

            'costOfGoodsSold' =>
                $costOfGoodsSold,

            'grossProfit' =>
                $grossProfit,

            'grossProfitMargin' =>
                $grossProfitMargin,

            'completedSales' =>
                $completedSales,

            'totalTransactions' =>
                $completedSales,

            'itemsSold' =>
                $itemsSold,

            'averageSale' =>
                $averageSale,

            'missingCostItems' =>
                $missingCostItems,

            'incompleteCostOrders' =>
                $incompleteCostOrders,

            'hasCompleteCost' =>
                $hasCompleteCost,
        ];
    }

    private function getSalesTrend(
        $salesQuery,
        array $period
    ): array {
        $dateBounds = (clone $salesQuery)
            ->selectRaw(
                'MIN(completed_at) AS first_sale'
            )
            ->selectRaw(
                'MAX(completed_at) AS last_sale'
            )
            ->first();

        $today = CarbonImmutable::now(self::TIMEZONE)
            ->startOfDay();

        $start = $period['start'];

        $end = $period['end'];

        if ($start === null && $dateBounds->first_sale) {
            $start = CarbonImmutable::parse(
                $dateBounds->first_sale,
                'UTC'
            )
                ->setTimezone(self::TIMEZONE)
                ->startOfDay();
        }

        if ($end === null && $dateBounds->last_sale) {
            $end = CarbonImmutable::parse(
                $dateBounds->last_sale,
                'UTC'
            )
                ->setTimezone(self::TIMEZONE)
                ->startOfDay();
        }

        $start = $start ?? $end ?? $today;
        $end = $end ?? $start;

        if ($start->greaterThan($end)) {
            $end = $start;
        }

        $days = (int) $start->diffInDays($end);

        if ($period['type'] === 'daily' || $days === 0) {
            $grouping = 'hourly';

            $sqlFormat = '%Y-%m-%d %H:00';

            $keyFormat = 'Y-m-d H:00';

            $labelFormat = 'g A';

            $cursor = $start->startOfDay();

            $lastPoint = $end->endOfDay();
        } elseif ($period['type'] === 'yearly') {
            $grouping = 'monthly';

            $sqlFormat = '%Y-%m';

            $keyFormat = 'Y-m';

            $labelFormat = 'M';

            $cursor = $start->startOfMonth();

            $lastPoint = $end->endOfMonth();
        } elseif ($days <= 92) {
            $grouping = 'daily';

            $sqlFormat = '%Y-%m-%d';

            $keyFormat = 'Y-m-d';

            $labelFormat = 'M j';

            $cursor = $start->startOfDay();

            $lastPoint = $end->endOfDay();
        } elseif ($days <= 730) {
            $grouping = 'monthly';

            $sqlFormat = '%Y-%m';

            $keyFormat = 'Y-m';

            $labelFormat = 'M Y';

            $cursor = $start->startOfMonth();

            $lastPoint = $end->endOfMonth();
        } else {
            $grouping = 'yearly';

            $sqlFormat = '%Y';

            $keyFormat = 'Y';

            $labelFormat = 'Y';

            $cursor = $start->startOfYear();

            $lastPoint = $end->endOfYear();
        }

        $dateExpression = "
            DATE_FORMAT(
                DATE_ADD(
                    sales_orders.completed_at,
                    INTERVAL 8 HOUR
                ),
                '{$sqlFormat}'
            )
        ";

        $records = $this->getFinancialQuery($salesQuery)
            ->selectRaw(
                "{$dateExpression} AS period_key"
            )
            ->selectRaw(
                'COUNT(*) AS transactions'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(sales_orders.total_amount),
                    0
                ) AS revenue'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(item_costs.inventory_cost),
                    0
                ) AS inventory_cost'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(item_costs.quantity_sold),
                    0
                ) AS items_sold'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(
                        CASE
                            WHEN item_costs.order_id IS NULL
                                OR item_costs.missing_cost_items > 0
                            THEN 1
                            ELSE 0
                        END
                    ),
                    0
                ) AS incomplete_cost_orders'
            )
            ->groupByRaw($dateExpression)
            ->orderBy('period_key')
            ->get()
            ->keyBy('period_key');

        $points = [];

        while ($cursor->lessThanOrEqualTo($lastPoint)) {
            $key = $cursor->format($keyFormat);

            $record = $records->get($key);

            $revenue = $this->money(
                $record?->revenue ?? 0
            );

            $hasCompleteCost =
                (int) ($record?->incomplete_cost_orders ?? 0) === 0;

            $costOfGoodsSold = $hasCompleteCost
                ? $this->money($record?->inventory_cost ?? 0)
                : null;

            $grossProfit = $this->calculateGrossProfit(
                $revenue,
                $costOfGoodsSold
            );

            $points[] = [
                'key' => $key,

                'label' =>
                    $cursor->format($labelFormat),

                'revenue' =>
                    $revenue,

                'costOfGoodsSold' =>
                    $costOfGoodsSold,

                'grossProfit' =>
                    $grossProfit,

                'transactions' =>
                    (int) ($record?->transactions ?? 0),

                'itemsSold' =>
                    (int) ($record?->items_sold ?? 0),

                'hasCompleteCost' =>
                    $hasCompleteCost,
            ];

            $cursor = match ($grouping) {
                'hourly' => $cursor->addHour(),
                'daily' => $cursor->addDay(),
                'monthly' => $cursor->addMonth(),
                'yearly' => $cursor->addYear(),
            };
        }

        return [
            'grouping' => $grouping,

            'startDate' =>
                $start->toDateString(),

            'endDate' =>
                $end->toDateString(),

            'data' => $points,
        ];
    }

    private function getProductPerformance(
        $salesQuery
    ): array {
        $products = DB::table('order_items')
            ->leftJoin(
                'products',
                'products.id',
                '=',
                'order_items.product_id'
            )
            ->whereIn(
                'order_items.order_id',
                (clone $salesQuery)->select('orders.id')
            )
            ->select('order_items.product_id')
            ->selectRaw(
                'COALESCE(
                    products.name,
                    MAX(order_items.product_name)
                ) AS product_name'
            )
            ->selectRaw(
                'COALESCE(
                    products.sku,
                    MAX(order_items.product_sku)
                ) AS product_sku'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(order_items.quantity),
                    0
                ) AS quantity_sold'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(order_items.subtotal),
                    0
                ) AS gross_revenue'
            )
            ->selectRaw(
                'COALESCE(
                    SUM(order_items.total_cost),
                    0
                ) AS inventory_cost'
            )
            ->selectRaw(
                'COUNT(
                    DISTINCT order_items.order_id
                ) AS transactions'
            )
            ->selectRaw(
                'SUM(
                    CASE
                        WHEN order_items.unit_cost IS NULL
                            OR order_items.total_cost IS NULL
                        THEN 1
                        ELSE 0
                    END
                ) AS missing_cost_items'
            )
            ->groupBy([
                'order_items.product_id',
                'products.name',
                'products.sku',
            ])
            ->orderByDesc('quantity_sold')
            ->orderByDesc('gross_revenue')
            ->orderBy('product_name')
            ->get();

        return $products->map(function ($product) {
            $revenue = $this->money(
                $product->gross_revenue
            );

            $hasCompleteCost =
                (int) $product->missing_cost_items === 0;

            $costOfGoodsSold = $hasCompleteCost
                ? $this->money($product->inventory_cost)
                : null;

            $grossProfit = $this->calculateGrossProfit(
                $revenue,
                $costOfGoodsSold
            );

            return [
                'productId' =>
                    $product->product_id,

                'productName' =>
                    $product->product_name,

                'productSku' =>
                    $product->product_sku,

                'quantitySold' =>
                    (int) $product->quantity_sold,

                'transactions' =>
                    (int) $product->transactions,

                'revenue' =>
                    $revenue,

                'grossRevenue' =>
                    $revenue,

                'costOfGoodsSold' =>
                    $costOfGoodsSold,

                'grossProfit' =>
                    $grossProfit,

                'grossProfitMargin' =>
                    $this->calculateProfitMargin(
                        $revenue,
                        $grossProfit
                    ),

                'missingCostItems' =>
                    (int) $product->missing_cost_items,

                'hasCompleteCost' =>
                    $hasCompleteCost,

                'beforeOrderDiscounts' =>
                    true,
            ];
        })
            ->values()
            ->all();
    }

    private function calculateGrossProfit(
        $revenue,
        $costOfGoodsSold
    ): ?string {
        if ($costOfGoodsSold === null) {
            return null;
        }

        return (string) BigDecimal::of(
            (string) $revenue
        )
            ->minus((string) $costOfGoodsSold)
            ->toScale(
                2,
                RoundingMode::HalfUp
            );
    }

    private function calculateProfitMargin(
        $revenue,
        $grossProfit
    ): ?string {
        if (
            $grossProfit === null ||
            BigDecimal::of((string) $revenue)
                ->isLessThanOrEqualTo(0)
        ) {
            return null;
        }

        return (string) BigDecimal::of(
            (string) $grossProfit
        )
            ->multipliedBy(100)
            ->dividedBy(
                (string) $revenue,
                2,
                RoundingMode::HalfUp
            );
    }

    private function money($value): string
    {
        return (string) BigDecimal::of(
            (string) ($value ?? 0)
        )->toScale(
            2,
            RoundingMode::HalfUp
        );
    }
}