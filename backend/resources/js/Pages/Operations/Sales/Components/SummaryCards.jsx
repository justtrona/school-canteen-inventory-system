import React from "react";

import {
    PhilippinePeso,
    ShoppingBag,
    PackageCheck,
    TrendingUp,
    Package,
    Percent,
    Receipt,
} from "lucide-react";

import SummaryCard from "./SummaryCard.jsx";

import {
    formatCurrency,
    formatNumber,
} from "../Utils/formatters.js";

function isValidNumber(value) {
    return (
        value !== null &&
        value !== undefined &&
        value !== "" &&
        Number.isFinite(Number(value))
    );
}

function formatFinancialValue(value) {
    return isValidNumber(value)
        ? formatCurrency(value)
        : "N/A";
}

function formatPercentage(value) {
    return isValidNumber(value)
        ? `${Number(value).toFixed(2)}%`
        : "N/A";
}

function getValueStatus(value) {
    if (!isValidNumber(value)) {
        return "default";
    }

    const amount = Number(value);

    if (amount > 0) {
        return "positive";
    }

    if (amount < 0) {
        return "negative";
    }

    return "default";
}

export default function SummaryCards({
    summary = {},
}) {
    const totalRevenue =
        summary.totalRevenue ??
        summary.totalSales;

    const costOfGoodsSold =
        summary.costOfGoodsSold;

    const grossProfit =
        summary.grossProfit;

    const grossProfitMargin =
        summary.grossProfitMargin;

    const completedTransactions =
        summary.totalTransactions ??
        summary.completedSales ??
        0;

    const itemsSold =
        summary.itemsSold ?? 0;

    const averageSale =
        summary.averageSale ?? 0;

    const hasCompleteCost =
        summary.hasCompleteCost !== false;

    const cards = [
        {
            label: "Total Revenue",
            value: formatFinancialValue(
                totalRevenue
            ),
            icon: PhilippinePeso,
            color: "total",
            description:
                "Revenue from completed sales",
            unavailable:
                !isValidNumber(totalRevenue),
        },
        {
            label: "Cost of Goods Sold",
            value: formatFinancialValue(
                costOfGoodsSold
            ),
            icon: Package,
            color: "cost",
            description:
                "Acquisition cost of sold products",
            unavailable:
                !hasCompleteCost ||
                !isValidNumber(costOfGoodsSold),
        },
        {
            label: "Gross Profit",
            value: formatFinancialValue(
                grossProfit
            ),
            icon: TrendingUp,
            color: "profit",
            description:
                "Revenue less cost of goods sold",
            valueStatus:
                getValueStatus(grossProfit),
            unavailable:
                !hasCompleteCost ||
                !isValidNumber(grossProfit),
        },
        {
            label: "Gross Profit Margin",
            value: formatPercentage(
                grossProfitMargin
            ),
            icon: Percent,
            color: "margin",
            description:
                "Gross profit as a percentage of revenue",
            valueStatus:
                getValueStatus(grossProfitMargin),
            unavailable:
                !hasCompleteCost ||
                !isValidNumber(grossProfitMargin),
        },
        {
            label: "Completed Transactions",
            value: formatNumber(
                completedTransactions
            ),
            icon: ShoppingBag,
            color: "completed",
            description:
                "Successfully completed and paid orders",
        },
        {
            label: "Total Items Sold",
            value: formatNumber(itemsSold),
            icon: PackageCheck,
            color: "items",
            description:
                "Total quantity of products sold",
        },
        {
            label: "Average Transaction Value",
            value: formatFinancialValue(
                averageSale
            ),
            icon: Receipt,
            color: "average",
            description:
                "Average revenue per completed transaction",
        },
    ];

    return (
        <div className="sales-summary-grid">
            {cards.map((card) => (
                <SummaryCard
                    key={card.label}
                    {...card}
                />
            ))}
        </div>
    );
}