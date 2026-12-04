import React from "react";

import {
    Package,
    PackageCheck,
    PackageX,
    Boxes,
    Wallet,
    TrendingUp,
    AlertTriangle,
    ArrowDownToLine,
    ArrowUpFromLine,
    ArrowLeftRight,
    Receipt,
    Truck,
    ShoppingBag,
    Archive,
} from "lucide-react";

import {
    formatCurrency,
    formatNumber,
    formatStockQuantities,
    getValueStatus,
} from "../Utils/formatters.js";

function SummaryCard({
    label,
    value,
    icon: Icon,
    color = "green",
    description = "",
    valueStatus = "default",
}) {
    return (
        <div className="inventory-report-summary-card">
            <div className="inventory-report-summary-card-top">
                <span className="inventory-report-summary-label">
                    {label}
                </span>

                <div
                    className={`inventory-report-summary-icon inventory-report-icon-${color}`}
                >
                    <Icon
                        size={20}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />
                </div>
            </div>

            <h2
                className={`inventory-report-summary-value inventory-report-value-${valueStatus}`}
            >
                {value}
            </h2>

            {description && (
                <p className="inventory-report-summary-description">
                    {description}
                </p>
            )}
        </div>
    );
}

function getOverviewCards(summary) {
    return [
        {
            label: "Total Products",
            value: formatNumber(summary.totalProducts),
            icon: Package,
            color: "green",
            description: `${formatNumber(
                summary.activeProducts
            )} active products`,
        },
        {
            label: "Inventory Value",
            value: formatCurrency(summary.inventoryValue),
            icon: Wallet,
            color: "green",
            description: "Based on weighted average cost",
            valueStatus:
                summary.hasCompleteCost === false
                    ? "unavailable"
                    : "default",
        },
        {
            label: "Stock Quantity",
            value: formatStockQuantities(
                summary.stockQuantities
            ),
            icon: Boxes,
            color: "blue",
            description: "Available quantity by unit",
        },
        {
            label: "Stocked Products",
            value: formatNumber(summary.stockedProducts),
            icon: PackageCheck,
            color: "teal",
            description: "Products with available stock",
        },
        {
            label: "Potential Revenue",
            value: formatCurrency(summary.potentialRevenue),
            icon: ShoppingBag,
            color: "blue",
            description: "Estimated value at selling prices",
        },
        {
            label: "Potential Gross Profit",
            value: formatCurrency(
                summary.potentialGrossProfit
            ),
            icon: TrendingUp,
            color: "green",
            description: "Potential revenue less inventory cost",
            valueStatus: getValueStatus(
                summary.potentialGrossProfit
            ),
        },
        {
            label: "Low Stock",
            value: formatNumber(summary.lowStockProducts),
            icon: AlertTriangle,
            color: "orange",
            description: "At or below reorder level",
        },
        {
            label: "Out of Stock",
            value: formatNumber(summary.outOfStockProducts),
            icon: PackageX,
            color: "red",
            description: "Products with no available stock",
        },
    ];
}

function getStockInCards(summary) {
    return [
        {
            label: "Purchase Receipts",
            value: formatNumber(summary.totalReceipts),
            icon: Receipt,
            color: "green",
            description: "Recorded stock in receipts",
        },
        {
            label: "Total Purchase Cost",
            value: formatCurrency(summary.totalCost),
            icon: Wallet,
            color: "green",
            description: "Total acquisition cost",
            valueStatus:
                summary.hasCompleteCost === false
                    ? "unavailable"
                    : "default",
        },
        {
            label: "Quantity Received",
            value: formatStockQuantities(
                summary.stockQuantities
            ),
            icon: ArrowDownToLine,
            color: "teal",
            description: "Received quantity by unit",
        },
        {
            label: "Purchased Products",
            value: formatNumber(summary.totalProducts),
            icon: Package,
            color: "blue",
            description: "Unique products received",
        },
        {
            label: "Total Suppliers",
            value: formatNumber(summary.totalSuppliers),
            icon: Truck,
            color: "purple",
            description: "Suppliers in the selected report",
        },
    ];
}

function getStockOutCards(summary) {
    return [
        {
            label: "Stock Out Records",
            value: formatNumber(
                summary.stockOutMovements
            ),
            icon: Receipt,
            color: "orange",
            description: "Recorded non-sale deductions",
        },
        {
            label: "Total Deduction Cost",
            value: formatCurrency(summary.stockOutCost),
            icon: Wallet,
            color: "red",
            description: "Acquisition cost of deducted stock",
            valueStatus:
                summary.hasCompleteCost === false
                    ? "unavailable"
                    : "default",
        },
        {
            label: "Quantity Deducted",
            value: formatStockQuantities(
                summary.stockQuantities,
                "outgoingQuantity"
            ),
            icon: ArrowUpFromLine,
            color: "orange",
            description: "Deducted quantity by unit",
        },
        {
            label: "Affected Products",
            value: formatNumber(summary.totalProducts),
            icon: Package,
            color: "blue",
            description: "Unique products with deductions",
        },
    ];
}

function getStockMovementCards(summary) {
    return [
        {
            label: "Total Movements",
            value: formatNumber(summary.totalMovements),
            icon: ArrowLeftRight,
            color: "green",
            description: "Recorded inventory movements",
        },
        {
            label: "Stock In Movements",
            value: formatNumber(
                summary.stockInMovements
            ),
            icon: ArrowDownToLine,
            color: "green",
            description: "Inventory additions",
        },
        {
            label: "Stock Out Movements",
            value: formatNumber(
                summary.stockOutMovements
            ),
            icon: ArrowUpFromLine,
            color: "orange",
            description: "Non-sale inventory deductions",
        },
        {
            label: "Sale Movements",
            value: formatNumber(summary.saleMovements),
            icon: ShoppingBag,
            color: "blue",
            description: "Inventory deductions from POS sales",
        },
        {
            label: "Incoming Stock Cost",
            value: formatCurrency(summary.incomingCost),
            icon: ArrowDownToLine,
            color: "teal",
            description: "Acquisition cost of incoming stock",
            valueStatus:
                summary.hasCompleteCost === false
                    ? "unavailable"
                    : "default",
        },
        {
            label: "Outgoing Stock Cost",
            value: formatCurrency(summary.outgoingCost),
            icon: ArrowUpFromLine,
            color: "orange",
            description: "Combined sale and non-sale deductions",
            valueStatus:
                summary.hasCompleteCost === false
                    ? "unavailable"
                    : "default",
        },
        {
            label: "Net Inventory Cost Change",
            value: formatCurrency(
                summary.netInventoryCostChange
            ),
            icon: Wallet,
            color: "green",
            description: "Incoming cost less outgoing cost",
            valueStatus: getValueStatus(
                summary.netInventoryCostChange
            ),
        },
    ];
}

function getStockAlertCards(summary) {
    return [
        {
            label: "Total Stock Alerts",
            value: formatNumber(
                summary.stockAlertProducts
            ),
            icon: AlertTriangle,
            color: "orange",
            description: "Products requiring attention",
        },
        {
            label: "Low Stock Products",
            value: formatNumber(summary.lowStockProducts),
            icon: Boxes,
            color: "orange",
            description: "Products at or below reorder level",
        },
        {
            label: "Out of Stock Products",
            value: formatNumber(
                summary.outOfStockProducts
            ),
            icon: PackageX,
            color: "red",
            description: "Products requiring replenishment",
        },
        {
            label: "Remaining Stock Value",
            value: formatCurrency(summary.inventoryValue),
            icon: Wallet,
            color: "green",
            description: "Remaining value of affected products",
            valueStatus:
                summary.hasCompleteCost === false
                    ? "unavailable"
                    : "default",
        },
    ];
}

export default function SummaryCards({
    report = "overview",
    summary = {},
    reportSummary = {},
}) {
    let cards;

    switch (report) {
        case "stock-in":
            cards = getStockInCards(reportSummary);
            break;

        case "stock-out":
            cards = getStockOutCards(reportSummary);
            break;

        case "stock-movements":
            cards = getStockMovementCards(reportSummary);
            break;

        case "stock-alerts":
            cards = getStockAlertCards(reportSummary);
            break;

        default:
            cards = getOverviewCards(summary);
            break;
    }

    return (
        <section
            className={`inventory-report-summary-grid inventory-report-summary-${report}`}
            data-card-count={cards.length}
            aria-label="Inventory report summary"
        >
            {cards.map((card) => (
                <SummaryCard
                    key={card.label}
                    {...card}
                />
            ))}
        </section>
    );
}