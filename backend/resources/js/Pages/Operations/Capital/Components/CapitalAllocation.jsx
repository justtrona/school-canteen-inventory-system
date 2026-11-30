import React from "react";

import {
    PieChart,
    Package,
    ShoppingBag,
    PackageMinus,
} from "lucide-react";

const currencyFormatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

function toAmount(value) {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    const amount = Number(value);

    return Number.isFinite(amount) ? amount : null;
}

function formatCurrency(value) {
    const amount = toAmount(value);

    return amount === null
        ? "Unavailable"
        : currencyFormatter.format(amount);
}

function formatPercentage(value, total) {
    if (
        value === null ||
        total === null ||
        value < 0 ||
        total <= 0
    ) {
        return "—";
    }

    return `${((value / total) * 100).toFixed(2)}%`;
}

export default function CapitalAllocation({
    summary = {},
}) {
    const totalCapital = toAmount(
        summary.totalPurchaseCost
    );

    const inventoryValue = toAmount(
        summary.inventoryValue
    );

    const soldInventoryCost = toAmount(
        summary.soldInventoryCost
    );

    const stockOutCost = toAmount(
        summary.stockOutCost
    );

    const totalAllocated = toAmount(
        summary.totalAllocatedCapital
    );

    const reconciliationDifference = toAmount(
        summary.reconciliationDifference
    );

    const absoluteReconciliationDifference = toAmount(
        summary.absoluteReconciliationDifference
    );

    const allocations = [
        {
            key: "inventory",
            label: "Remaining Inventory",
            description: "Capital held in remaining stock",
            value: inventoryValue,
            color: "#16803d",
            icon: Package,
        },
        {
            key: "sold",
            label: "Cost of Sold Inventory",
            description: "Acquisition cost of sold merchandise",
            value: soldInventoryCost,
            color: "#3b82f6",
            icon: ShoppingBag,
        },
        {
            key: "stock-out",
            label: "Non-sale Stock Out",
            description: "Cost of removed inventory",
            value: stockOutCost,
            color: "#f59e0b",
            icon: PackageMinus,
        },
    ];

    const hasCompleteData =
        totalCapital !== null &&
        totalAllocated !== null &&
        allocations.every(
            (item) => item.value !== null
        );

    const hasValidAmounts =
        hasCompleteData &&
        totalCapital >= 0 &&
        totalAllocated >= 0 &&
        allocations.every(
            (item) => item.value >= 0
        );

    const isReconciled =
        summary.reconciliationStatus === "reconciled" &&
        reconciliationDifference === 0 &&
        absoluteReconciliationDifference === 0 &&
        toAmount(summary.unreconciledProducts) === 0 &&
        toAmount(summary.incompleteProducts) === 0 &&
        toAmount(summary.quantityMismatchProducts) === 0;

    const calculatedAllocated = hasCompleteData
        ? allocations.reduce(
            (total, item) => total + item.value,
            0
        )
        : null;

    const canRenderChart =
        hasValidAmounts &&
        totalCapital > 0 &&
        calculatedAllocated > 0 &&
        isReconciled &&
        Math.abs(
            calculatedAllocated - totalAllocated
        ) < 0.005 &&
        Math.abs(
            totalCapital - totalAllocated
        ) < 0.005;

    const radius = 78;
    const circumference = 2 * Math.PI * radius;

    let accumulatedLength = 0;

    const segments = canRenderChart
        ? allocations.map((item) => {
            const length =
                (item.value / calculatedAllocated) *
                circumference;

            const segment = {
                ...item,
                length,
                offset: accumulatedLength,
            };

            accumulatedLength += length;

            return segment;
        })
        : [];

    let chartMessage = "";

    if (
        !hasCompleteData ||
        summary.reconciliationStatus === "incomplete"
    ) {
        chartMessage =
            "Incomplete costing information.";
    } else if (!hasValidAmounts) {
        chartMessage =
            "Invalid capital allocation amounts.";
    } else if (!isReconciled) {
        chartMessage =
            "Capital records require verification.";
    } else if (
        totalCapital === 0 &&
        totalAllocated === 0
    ) {
        chartMessage =
            "No recorded capital investment yet.";
    } else {
        chartMessage =
            "Capital allocation data is unavailable or inconsistent.";
    }

    return (
        <section
            className="capital-allocation-card"
            aria-labelledby="capital-allocation-title"
        >
            <div className="capital-allocation-header">
                <div className="capital-allocation-heading">
                    <div className="capital-section-icon">
                        <PieChart
                            size={22}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>

                    <div>
                        <h2 id="capital-allocation-title">
                            Capital Allocation
                        </h2>

                        <p>
                            Distribution of total merchandise
                            acquisition costs.
                        </p>
                    </div>
                </div>
            </div>

            <div className="capital-allocation-body">
                <div className="capital-allocation-chart">
                    <div className="capital-donut-wrapper">
                        <svg
                            viewBox="0 0 200 200"
                            className="capital-donut-chart"
                            role="img"
                            aria-label={
                                canRenderChart
                                    ? "Capital allocation by remaining inventory, sold inventory, and non-sale stock deductions"
                                    : chartMessage
                            }
                        >
                            <circle
                                cx="100"
                                cy="100"
                                r={radius}
                                fill="none"
                                stroke="#e5e7eb"
                                strokeWidth="26"
                            />

                            {segments
                                .filter(
                                    (segment) =>
                                        segment.value > 0
                                )
                                .map((segment) => (
                                    <circle
                                        key={segment.key}
                                        cx="100"
                                        cy="100"
                                        r={radius}
                                        fill="none"
                                        stroke={segment.color}
                                        strokeWidth="26"
                                        strokeDasharray={`${segment.length} ${circumference}`}
                                        strokeDashoffset={
                                            -segment.offset
                                        }
                                        transform="rotate(-90 100 100)"
                                    >
                                        <title>
                                            {segment.label}:{" "}
                                            {formatCurrency(
                                                segment.value
                                            )}
                                            {" — "}
                                            {formatPercentage(
                                                segment.value,
                                                totalCapital
                                            )}
                                        </title>
                                    </circle>
                                ))}
                        </svg>

                        <div className="capital-donut-center">
                            <span className="capital-donut-label">
                                Total Capital
                            </span>

                            <strong className="capital-donut-value">
                                {formatCurrency(totalCapital)}
                            </strong>

                            <span className="capital-donut-caption">
                                Merchandise purchases
                            </span>
                        </div>
                    </div>

                    {!canRenderChart && (
                        <p className="capital-chart-empty">
                            {chartMessage}
                        </p>
                    )}
                </div>

                <div className="capital-allocation-breakdown">
                    {allocations.map((item) => {
                        const Icon = item.icon;

                        const percentage =
                            formatPercentage(
                                item.value,
                                totalCapital
                            );

                        const progressWidth =
                            item.value !== null &&
                            item.value >= 0 &&
                            totalCapital !== null &&
                            totalCapital > 0
                                ? Math.min(
                                    100,
                                    Math.max(
                                        0,
                                        (
                                            item.value /
                                            totalCapital
                                        ) * 100
                                    )
                                )
                                : 0;

                        return (
                            <div
                                key={item.key}
                                className="capital-allocation-item"
                            >
                                <div className="capital-allocation-item-header">
                                    <div className="capital-allocation-item-info">
                                        <div
                                            className="capital-allocation-item-icon"
                                            style={{
                                                color: item.color,
                                                backgroundColor:
                                                    `${item.color}18`,
                                            }}
                                        >
                                            <Icon
                                                size={19}
                                                strokeWidth={1.8}
                                                aria-hidden="true"
                                            />
                                        </div>

                                        <div>
                                            <h3>{item.label}</h3>

                                            <p>
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="capital-allocation-item-amount">
                                        <strong>
                                            {formatCurrency(
                                                item.value
                                            )}
                                        </strong>

                                        <span>
                                            {percentage}
                                        </span>
                                    </div>
                                </div>

                                <div
                                    className="capital-allocation-progress"
                                    aria-hidden="true"
                                >
                                    <div
                                        className="capital-allocation-progress-fill"
                                        style={{
                                            width: `${progressWidth}%`,
                                            backgroundColor:
                                                item.color,
                                        }}
                                    />
                                </div>
                            </div>
                        );
                    })}

                    <div className="capital-allocation-total">
                        <span>
                            Total Allocated Capital
                        </span>

                        <strong>
                            {formatCurrency(totalAllocated)}
                        </strong>
                    </div>
                </div>
            </div>
        </section>
    );
}