<?php

namespace App\Services;

use Brick\Math\BigDecimal;
use Brick\Math\RoundingMode;
use InvalidArgumentException;

class InventoryCostingService
{
    public const QUANTITY_SCALE = 3;
    public const UNIT_COST_SCALE = 6;
    public const MONEY_SCALE = 2;

    public function calculateWeightedAverage(
        string|int $currentQuantity,
        string|int|null $currentAverageCost,
        string|int $incomingQuantity,
        string|int $incomingUnitCost
    ): ?string {
        $currentQuantity = $this->quantity($currentQuantity);
        $incomingQuantity = $this->quantity($incomingQuantity);
        $incomingUnitCost = $this->unitCost($incomingUnitCost);

        if ($incomingQuantity->isLessThanOrEqualTo(0)) {
            throw new InvalidArgumentException(
                'Incoming quantity must be greater than zero.'
            );
        }

        if ($currentQuantity->isZero()) {
            return (string) $incomingUnitCost;
        }

        if ($currentAverageCost === null) {
            return null;
        }

        $currentAverageCost = $this->unitCost(
            $currentAverageCost
        );

        $currentValue = $currentQuantity->multipliedBy(
            $currentAverageCost
        );

        $incomingValue = $incomingQuantity->multipliedBy(
            $incomingUnitCost
        );

        $totalQuantity = $currentQuantity->plus(
            $incomingQuantity
        );

        return (string) $currentValue
            ->plus($incomingValue)
            ->dividedBy(
                $totalQuantity,
                self::UNIT_COST_SCALE,
                RoundingMode::HalfUp
            );
    }

    public function calculateTotalCost(
        string|int $quantity,
        string|int|null $unitCost
    ): ?string {
        $quantity = $this->quantity($quantity);

        if ($unitCost === null) {
            return null;
        }

        return (string) $quantity
            ->multipliedBy($this->unitCost($unitCost))
            ->toScale(
                self::MONEY_SCALE,
                RoundingMode::HalfUp
            );
    }

    public function calculateStockIn(
        string|int $currentQuantity,
        string|int|null $currentAverageCost,
        string|int $incomingQuantity,
        string|int $incomingUnitCost
    ): array {
        $currentQuantity = $this->quantity($currentQuantity);
        $incomingQuantity = $this->quantity($incomingQuantity);
        $incomingUnitCost = $this->unitCost($incomingUnitCost);

        if ($incomingQuantity->isLessThanOrEqualTo(0)) {
            throw new InvalidArgumentException(
                'Stock In quantity must be greater than zero.'
            );
        }

        $averageCostBefore = $currentQuantity->isZero()
            ? null
            : $this->normalizeUnitCost($currentAverageCost);

        $quantityAfter = $currentQuantity->plus(
            $incomingQuantity
        );

        $averageCostAfter = $this->calculateWeightedAverage(
            (string) $currentQuantity,
            $averageCostBefore,
            (string) $incomingQuantity,
            (string) $incomingUnitCost
        );

        return [
            'quantity_change' => (string) $incomingQuantity,
            'quantity_before' => (string) $currentQuantity,
            'quantity_after' => (string) $quantityAfter,
            'unit_cost' => (string) $incomingUnitCost,
            'total_cost' => $this->calculateTotalCost(
                (string) $incomingQuantity,
                (string) $incomingUnitCost
            ),
            'average_cost_before' => $averageCostBefore,
            'average_cost_after' => $averageCostAfter,
        ];
    }

    public function calculateStockOut(
        string|int $currentQuantity,
        string|int|null $currentAverageCost,
        string|int $outgoingQuantity
    ): array {
        $currentQuantity = $this->quantity($currentQuantity);
        $outgoingQuantity = $this->quantity($outgoingQuantity);

        if ($outgoingQuantity->isLessThanOrEqualTo(0)) {
            throw new InvalidArgumentException(
                'Outgoing quantity must be greater than zero.'
            );
        }

        if ($outgoingQuantity->isGreaterThan($currentQuantity)) {
            throw new InvalidArgumentException(
                'Insufficient inventory quantity.'
            );
        }

        $averageCostBefore = $this->normalizeUnitCost(
            $currentAverageCost
        );

        $quantityAfter = $currentQuantity->minus(
            $outgoingQuantity
        );

        $averageCostAfter = $quantityAfter->isZero()
            ? null
            : $averageCostBefore;

        return [
            'quantity_change' => (string) $outgoingQuantity->negated(),
            'quantity_before' => (string) $currentQuantity,
            'quantity_after' => (string) $quantityAfter,
            'unit_cost' => $averageCostBefore,
            'total_cost' => $this->calculateTotalCost(
                (string) $outgoingQuantity,
                $averageCostBefore
            ),
            'average_cost_before' => $averageCostBefore,
            'average_cost_after' => $averageCostAfter,
        ];
    }

    public function calculateSale(
        string|int $currentQuantity,
        string|int|null $currentAverageCost,
        int $soldQuantity
    ): array {
        return $this->calculateStockOut(
            $currentQuantity,
            $currentAverageCost,
            $soldQuantity
        );
    }

    public function calculateInventoryValue(
        string|int $quantity,
        string|int|null $averageCost
    ): ?string {
        $quantity = $this->quantity($quantity);

        if ($quantity->isZero()) {
            return '0.00';
        }

        return $this->calculateTotalCost(
            (string) $quantity,
            $averageCost
        );
    }

    public function calculateGrossProfit(
        string|int $netSales,
        string|int|null $costOfGoodsSold
    ): ?string {
        if ($costOfGoodsSold === null) {
            return null;
        }

        return (string) BigDecimal::of($netSales)
            ->minus(BigDecimal::of($costOfGoodsSold))
            ->toScale(
                self::MONEY_SCALE,
                RoundingMode::HalfUp
            );
    }

    public function calculateGrossProfitMargin(
        string|int $netSales,
        string|int|null $costOfGoodsSold
    ): ?string {
        $netSales = BigDecimal::of($netSales);

        if (
            $netSales->isLessThanOrEqualTo(0)
            || $costOfGoodsSold === null
        ) {
            return null;
        }

        $grossProfit = $this->calculateGrossProfit(
            (string) $netSales,
            $costOfGoodsSold
        );

        return (string) BigDecimal::of($grossProfit)
            ->multipliedBy(100)
            ->dividedBy(
                $netSales,
                self::MONEY_SCALE,
                RoundingMode::HalfUp
            );
    }

    public function normalizeUnitCost(
        string|int|null $value
    ): ?string {
        if ($value === null) {
            return null;
        }

        return (string) $this->unitCost($value);
    }

    private function quantity(
        string|int $value
    ): BigDecimal {
        $quantity = BigDecimal::of($value);

        if ($quantity->isLessThan(0)) {
            throw new InvalidArgumentException(
                'Quantity cannot be negative.'
            );
        }

        return $quantity->toScale(
            self::QUANTITY_SCALE,
            RoundingMode::Unnecessary
        );
    }

    private function unitCost(
        string|int $value
    ): BigDecimal {
        $unitCost = BigDecimal::of($value);

        if ($unitCost->isLessThan(0)) {
            throw new InvalidArgumentException(
                'Unit cost cannot be negative.'
            );
        }

        return $unitCost->toScale(
            self::UNIT_COST_SCALE,
            RoundingMode::HalfUp
        );
    }
}