<?php

namespace App\Console\Commands;

use App\Services\InventoryCostingService;
use Brick\Math\BigDecimal;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Throwable;

class BackfillInventoryCosts extends Command
{
    protected $signature = 'inventory:backfill-costs
                            {--dry-run : Preview without saving changes}
                            {--apply : Save the calculated inventory costs}';

    protected $description =
        'Reconstruct historical inventory costs and order item COGS';

    public function handle(
        InventoryCostingService $costingService
    ): int {
        if (
            $this->option('dry-run') &&
            $this->option('apply')
        ) {
            $this->error(
                'Use either --dry-run or --apply, not both.'
            );

            return self::FAILURE;
        }

        $apply = (bool) $this->option('apply');

        $this->info(
            $apply
                ? 'Running inventory cost backfill...'
                : 'Running inventory cost backfill in dry-run mode...'
        );

        try {
            $summary = DB::transaction(
                function () use ($costingService, $apply) {
                    return $this->processInventory(
                        $costingService,
                        $apply
                    );
                },
                3
            );

            $this->newLine();

            $this->table(
                ['Metric', 'Result'],
                [
                    [
                        'Products inspected',
                        $summary['products'],
                    ],
                    [
                        'Stock movements inspected',
                        $summary['movements'],
                    ],
                    [
                        'Stock In receipts inspected',
                        $summary['receipts'],
                    ],
                    [
                        'Completed orders',
                        $summary['orders'],
                    ],
                    [
                        'Order items matched',
                        $summary['order_items'],
                    ],
                    [
                        'Total acquisition cost',
                        $summary['acquisition_cost'],
                    ],
                    [
                        'Current inventory value',
                        $summary['inventory_value'],
                    ],
                    [
                        'Net sales',
                        $summary['net_sales'],
                    ],
                    [
                        'Cost of goods sold',
                        $summary['cogs'],
                    ],
                    [
                        'Gross profit',
                        $summary['gross_profit'],
                    ],
                    [
                        'Gross profit margin',
                        $summary['gross_profit_margin'] === null
                            ? 'N/A'
                            : $summary['gross_profit_margin'] . '%',
                    ],
                    [
                        'Non-sale stock-out cost',
                        $summary['stock_out_cost'],
                    ],
                    [
                        'Inventory cost reconciliation difference',
                        $summary['reconciliation_difference'],
                    ],
                ]
            );

            $this->newLine();

            $this->table(
                [
                    'Product ID',
                    'Product',
                    'Quantity',
                    'Average Cost',
                    'Inventory Value',
                ],
                $summary['product_details']
            );

            $this->newLine();

            if ($apply) {
                $this->info(
                    'Inventory cost backfill completed successfully.'
                );

                $this->info(
                    'Historical costs have been saved.'
                );
            } else {
                $this->info(
                    'Dry run completed successfully.'
                );

                $this->warn(
                    'No database records were modified.'
                );

                $this->line(
                    'Run php artisan inventory:backfill-costs --apply to save the results.'
                );
            }

            return self::SUCCESS;
        } catch (Throwable $exception) {
            $this->newLine();

            $this->error(
                'Inventory cost backfill failed.'
            );

            $this->error(
                $exception->getMessage()
            );

            $this->warn(
                'No partial backfill changes were committed.'
            );

            return self::FAILURE;
        }
    }

    private function processInventory(
        InventoryCostingService $costingService,
        bool $apply
    ): array {
        $products = DB::table('products')
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('id');

        $movements = DB::table('stock_movements')
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        $receipts = DB::table('stock_in_receipts')
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('stock_movement_id');

        $orders = DB::table('orders')
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy('id');

        $orderItems = DB::table('order_items')
            ->orderBy('id')
            ->lockForUpdate()
            ->get();

        $states = [];
        $movementUpdates = [];
        $orderItemUpdates = [];
        $productUpdates = [];
        $productDetails = [];
        $matchedOrderItems = [];
        $matchedReceipts = [];

        $acquisitionCost = BigDecimal::of('0.00');
        $inventoryValue = BigDecimal::of('0.00');
        $stockOutCost = BigDecimal::of('0.00');
        $cogs = BigDecimal::of('0.00');
        $netSales = BigDecimal::of('0.00');

        foreach ($products as $product) {
            $states[$product->id] = [
                'quantity' => '0.000',
                'average_cost' => null,
            ];
        }

        $orderItemMap = [];

        foreach ($orderItems as $orderItem) {
            $key = $orderItem->order_id
                . ':'
                . $orderItem->product_id;

            $orderItemMap[$key][] = $orderItem;
        }

        foreach ($movements as $movement) {
            $product = $products->get(
                $movement->product_id
            );

            if (!$product) {
                throw new RuntimeException(
                    "Product missing for movement #{$movement->id}."
                );
            }

            $state = $states[$product->id];

            $this->assertDecimalEquals(
                $movement->quantity_before,
                $state['quantity'],
                "Movement #{$movement->id} quantity before mismatch."
            );

            $quantityChange = BigDecimal::of(
                (string) $movement->quantity_change
            );

            $recordedQuantityAfter = BigDecimal::of(
                (string) $movement->quantity_after
            );

            if ($recordedQuantityAfter->isLessThan(0)) {
                throw new RuntimeException(
                    "Negative inventory in movement #{$movement->id}."
                );
            }

            if (
                in_array(
                    $movement->type,
                    ['in', 'stock_in'],
                    true
                )
            ) {
                if (
                    $quantityChange->isLessThanOrEqualTo(0)
                ) {
                    throw new RuntimeException(
                        "Invalid Stock In quantity in movement #{$movement->id}."
                    );
                }

                $receipt = $receipts->get(
                    $movement->id
                );

                if (!$receipt) {
                    throw new RuntimeException(
                        "Missing receipt for movement #{$movement->id}."
                    );
                }

                if (
                    $receipt->unit_cost === null ||
                    $receipt->total_cost === null
                ) {
                    throw new RuntimeException(
                        "Missing acquisition cost in receipt #{$receipt->id}."
                    );
                }

                if (
                    BigDecimal::of(
                        (string) $receipt->unit_cost
                    )->isLessThan(0)
                ) {
                    throw new RuntimeException(
                        "Invalid acquisition cost in receipt #{$receipt->id}."
                    );
                }

                $costing = $costingService
                    ->calculateStockIn(
                        $state['quantity'],
                        $state['average_cost'],
                        (string) $quantityChange,
                        (string) $receipt->unit_cost
                    );

                $this->assertDecimalEquals(
                    $receipt->total_cost,
                    $costing['total_cost'],
                    "Receipt #{$receipt->id} total cost mismatch."
                );

                $acquisitionCost = $acquisitionCost->plus(
                    $costing['total_cost']
                );

                $matchedReceipts[$receipt->id] = true;
            } elseif (
                in_array(
                    $movement->type,
                    ['stock_out', 'sale'],
                    true
                )
            ) {
                if (
                    $quantityChange->isGreaterThanOrEqualTo(0)
                ) {
                    throw new RuntimeException(
                        "Invalid deduction in movement #{$movement->id}."
                    );
                }

                $costing = $costingService
                    ->calculateStockOut(
                        $state['quantity'],
                        $state['average_cost'],
                        (string) $quantityChange->negated()
                    );

                if ($costing['total_cost'] === null) {
                    throw new RuntimeException(
                        "Unknown inventory cost in movement #{$movement->id}."
                    );
                }

                if ($movement->type === 'sale') {
                    if (
                        $movement->reference_type !== 'order' ||
                        $movement->reference_id === null
                    ) {
                        throw new RuntimeException(
                            "Invalid order reference in movement #{$movement->id}."
                        );
                    }

                    $order = $orders->get(
                        $movement->reference_id
                    );

                    if (
                        !$order ||
                        $order->status !== 'completed'
                    ) {
                        throw new RuntimeException(
                            "Sale movement #{$movement->id} does not reference a completed order."
                        );
                    }

                    $key = $order->id
                        . ':'
                        . $product->id;

                    $matchingItems = $orderItemMap[$key] ?? [];

                    if (count($matchingItems) !== 1) {
                        throw new RuntimeException(
                            "Cannot uniquely match movement #{$movement->id} to an order item."
                        );
                    }

                    $orderItem = $matchingItems[0];

                    if (
                        isset(
                            $matchedOrderItems[$orderItem->id]
                        )
                    ) {
                        throw new RuntimeException(
                            "Order item #{$orderItem->id} is matched more than once."
                        );
                    }

                    $this->assertDecimalEquals(
                        $orderItem->quantity,
                        (string) $quantityChange->negated(),
                        "Order item #{$orderItem->id} quantity mismatch."
                    );

                    $this->assertExistingCost(
                        $orderItem->unit_cost,
                        $costing['unit_cost'],
                        "Order item #{$orderItem->id} unit cost conflict."
                    );

                    $this->assertExistingCost(
                        $orderItem->total_cost,
                        $costing['total_cost'],
                        "Order item #{$orderItem->id} total cost conflict."
                    );

                    $orderItemUpdates[$orderItem->id] = [
                        'unit_cost' => $costing['unit_cost'],
                        'total_cost' => $costing['total_cost'],
                    ];

                    $matchedOrderItems[$orderItem->id] = true;

                    $cogs = $cogs->plus(
                        $costing['total_cost']
                    );
                } else {
                    $stockOutCost = $stockOutCost->plus(
                        $costing['total_cost']
                    );
                }
            } else {
                throw new RuntimeException(
                    "Unsupported movement type '{$movement->type}' in movement #{$movement->id}."
                );
            }

            $this->assertDecimalEquals(
                $movement->quantity_change,
                $costing['quantity_change'],
                "Movement #{$movement->id} quantity change mismatch."
            );

            $this->assertDecimalEquals(
                $movement->quantity_after,
                $costing['quantity_after'],
                "Movement #{$movement->id} quantity after mismatch."
            );

            $costFields = [
                'unit_cost' =>
                    $costing['unit_cost'],

                'total_cost' =>
                    $costing['total_cost'],

                'average_cost_before' =>
                    $costing['average_cost_before'],

                'average_cost_after' =>
                    $costing['average_cost_after'],
            ];

            foreach ($costFields as $field => $value) {
                $this->assertExistingCost(
                    $movement->{$field},
                    $value,
                    "Movement #{$movement->id} {$field} conflict."
                );
            }

            $movementUpdates[$movement->id] = $costFields;

            $states[$product->id] = [
                'quantity' =>
                    $costing['quantity_after'],

                'average_cost' =>
                    $costing['average_cost_after'],
            ];
        }

        foreach ($receipts as $receipt) {
            if (!isset($matchedReceipts[$receipt->id])) {
                throw new RuntimeException(
                    "Receipt #{$receipt->id} has no matched Stock In movement."
                );
            }
        }

        foreach ($orderItems as $orderItem) {
            $order = $orders->get(
                $orderItem->order_id
            );

            if (!$order) {
                throw new RuntimeException(
                    "Missing order for order item #{$orderItem->id}."
                );
            }

            if (
                $order->status === 'completed' &&
                !isset($matchedOrderItems[$orderItem->id])
            ) {
                throw new RuntimeException(
                    "Completed order item #{$orderItem->id} has no matched sale movement."
                );
            }
        }

        $completedOrders = $orders->filter(
            fn ($order) => $order->status === 'completed'
        );

        $itemsByOrder = $orderItems->groupBy('order_id');

        foreach ($completedOrders as $order) {
            $items = $itemsByOrder->get(
                $order->id,
                collect()
            );

            if ($items->isEmpty()) {
                throw new RuntimeException(
                    "Completed order #{$order->id} has no items."
                );
            }

            $orderSubtotal = BigDecimal::of('0.00');

            foreach ($items as $item) {
                $expectedSubtotal = BigDecimal::of(
                    (string) $item->unit_price
                )->multipliedBy(
                    (string) $item->quantity
                );

                $this->assertDecimalEquals(
                    $item->subtotal,
                    (string) $expectedSubtotal,
                    "Order item #{$item->id} subtotal mismatch."
                );

                $orderSubtotal = $orderSubtotal->plus(
                    (string) $item->subtotal
                );
            }

            $this->assertDecimalEquals(
                $order->subtotal,
                (string) $orderSubtotal,
                "Order #{$order->id} subtotal mismatch."
            );

            $expectedTotal = $orderSubtotal->minus(
                (string) $order->discount_amount
            );

            $this->assertDecimalEquals(
                $order->total_amount,
                (string) $expectedTotal,
                "Order #{$order->id} total amount mismatch."
            );

            $netSales = $netSales->plus(
                (string) $order->total_amount
            );
        }

        foreach ($products as $product) {
            $state = $states[$product->id];

            $this->assertDecimalEquals(
                $product->quantity,
                $state['quantity'],
                "Current inventory quantity mismatch for {$product->name}."
            );

            $this->assertExistingCost(
                $product->average_cost,
                $state['average_cost'],
                "Existing average cost conflict for {$product->name}."
            );

            $value = $costingService
                ->calculateInventoryValue(
                    $state['quantity'],
                    $state['average_cost']
                );

            if ($value === null) {
                throw new RuntimeException(
                    "Unknown inventory value for {$product->name}."
                );
            }

            $inventoryValue = $inventoryValue->plus(
                $value
            );

            $productUpdates[$product->id] = [
                'average_cost' => $state['average_cost'],
            ];

            $productDetails[] = [
                $product->id,
                $product->name,
                $state['quantity'],
                $state['average_cost'] ?? 'NULL',
                $value,
            ];
        }

        $grossProfit = $costingService
            ->calculateGrossProfit(
                (string) $netSales,
                (string) $cogs
            );

        $grossProfitMargin = $costingService
            ->calculateGrossProfitMargin(
                (string) $netSales,
                (string) $cogs
            );

        $reconciliationDifference = $acquisitionCost
            ->minus($inventoryValue)
            ->minus($cogs)
            ->minus($stockOutCost);

        if ($apply) {
            foreach ($movementUpdates as $id => $values) {
                DB::table('stock_movements')
                    ->where('id', $id)
                    ->update($values);
            }

            foreach ($orderItemUpdates as $id => $values) {
                DB::table('order_items')
                    ->where('id', $id)
                    ->update($values);
            }

            foreach ($productUpdates as $id => $values) {
                DB::table('products')
                    ->where('id', $id)
                    ->update($values);
            }
        }

        return [
            'products' =>
                $products->count(),

            'movements' =>
                $movements->count(),

            'receipts' =>
                count($matchedReceipts),

            'orders' =>
                $completedOrders->count(),

            'order_items' =>
                count($matchedOrderItems),

            'acquisition_cost' =>
                (string) $acquisitionCost,

            'inventory_value' =>
                (string) $inventoryValue,

            'net_sales' =>
                (string) $netSales,

            'cogs' =>
                (string) $cogs,

            'gross_profit' =>
                $grossProfit,

            'gross_profit_margin' =>
                $grossProfitMargin,

            'stock_out_cost' =>
                (string) $stockOutCost,

            'reconciliation_difference' =>
                (string) $reconciliationDifference,

            'product_details' =>
                $productDetails,
        ];
    }

    private function assertDecimalEquals(
        mixed $actual,
        mixed $expected,
        string $message
    ): void {
        if ($actual === null || $expected === null) {
            throw new RuntimeException($message);
        }

        if (
            !BigDecimal::of((string) $actual)
                ->isEqualTo(
                    BigDecimal::of((string) $expected)
                )
        ) {
            throw new RuntimeException(
                $message
                . " Expected: {$expected}. Actual: {$actual}."
            );
        }
    }

    private function assertExistingCost(
        mixed $existing,
        mixed $calculated,
        string $message
    ): void {
        if ($existing === null) {
            return;
        }

        if ($calculated === null) {
            throw new RuntimeException($message);
        }

        $this->assertDecimalEquals(
            $existing,
            $calculated,
            $message
        );
    }
}