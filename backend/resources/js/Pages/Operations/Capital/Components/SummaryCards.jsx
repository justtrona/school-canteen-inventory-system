import React from "react";

import {
    Wallet,
    Package,
    ShoppingBag,
    PackageMinus,
    Banknote,
    TrendingUp,
} from "lucide-react";

import SummaryCard from "./SummaryCard";

const currencyFormatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

function formatCurrency(value) {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    const amount = Number(value);

    if (!Number.isFinite(amount)) {
        return null;
    }

    return currencyFormatter.format(amount);
}

export default function SummaryCards({ summary = {} }) {
    const cards = [
        {
            title: "Total Capital Invested",
            value: formatCurrency(
                summary.totalPurchaseCost
            ),
            description:
                "Total acquisition cost of recorded merchandise purchases.",
            icon: Wallet,
            variant: "green",
        },
        {
            title: "Current Inventory Value",
            value: formatCurrency(
                summary.inventoryValue
            ),
            description:
                "Total cost of remaining unsold inventory.",
            icon: Package,
            variant: "green",
        },
        {
            title: "Cost of Sold Inventory",
            value: formatCurrency(
                summary.soldInventoryCost
            ),
            description:
                "Acquisition cost of merchandise sold through POS.",
            icon: ShoppingBag,
            variant: "blue",
        },
        {
            title: "Stock Out Cost",
            value: formatCurrency(
                summary.stockOutCost
            ),
            description:
                "Total cost of non-sale inventory deductions.",
            icon: PackageMinus,
            variant: "amber",
        },
        {
            title: "Potential Sales Value",
            value: formatCurrency(
                summary.potentialSalesValue
            ),
            description:
                "Estimated sales revenue from remaining inventory.",
            icon: Banknote,
            variant: "blue",
        },
        {
            title: "Potential Gross Profit",
            value: formatCurrency(
                summary.potentialGrossProfit
            ),
            description:
                "Estimated gross profit from remaining inventory.",
            icon: TrendingUp,
            variant:
                summary.potentialGrossProfit !== null &&
                summary.potentialGrossProfit !== undefined &&
                Number(summary.potentialGrossProfit) < 0
                    ? "red"
                    : "green",
        },
    ];

    return (
        <section
            className="capital-summary-section"
            aria-label="Capital financial summary"
        >
            <div className="capital-summary-grid">
                {cards.map((card) => (
                    <SummaryCard
                        key={card.title}
                        title={card.title}
                        value={card.value}
                        description={card.description}
                        icon={card.icon}
                        variant={card.variant}
                    />
                ))}
            </div>
        </section>
    );
}