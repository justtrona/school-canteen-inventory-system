import React from "react";
import {
    ReceiptText,
    AlertCircle,
} from "lucide-react";

import SalesFilters from "./SalesFilters.jsx";
import SalesPagination from "./SalesPagination.jsx";

import {
    formatCurrency,
    formatDateTime,
    formatNumber,
    formatPaymentMethods,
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

function getProfitClass(value) {
    if (!isValidNumber(value)) {
        return "sales-value-unavailable";
    }

    const amount = Number(value);

    if (amount > 0) {
        return "sales-value-positive";
    }

    if (amount < 0) {
        return "sales-value-negative";
    }

    return "sales-value-default";
}

export default function SalesTable({
    sales = {},
    filterControls,
}) {
    const records = sales?.data ?? [];
    const total = sales?.total ?? 0;

    return (
        <section className="sales-records-section">
            <div className="sales-records-header">
                <div>
                    <h2>Sales Records</h2>

                    <p>
                        Monitor completed transactions,
                        sales revenue, and profitability
                        within the selected reporting period.
                    </p>
                </div>

                <span className="sales-record-count">
                    {formatNumber(total)}{" "}
                    {Number(total) === 1
                        ? "Sale"
                        : "Sales"}
                </span>
            </div>

            <SalesFilters controls={filterControls} />

            {records.length === 0 ? (
                <div className="sales-empty-state">
                    <div className="sales-empty-icon">
                        <ReceiptText
                            size={28}
                            strokeWidth={1.5}
                        />
                    </div>

                    <h3>No sales found</h3>

                    <p>
                        {filterControls.hasActiveFilters
                            ? "No sales match your current search."
                            : "No completed and paid transactions were recorded during the selected reporting period."}
                    </p>
                </div>
            ) : (
                <>
                    <div className="sales-table-wrapper">
                        <table className="sales-table">
                            <thead>
                                <tr>
                                    <th>Transaction Number</th>
                                    <th>Date &amp; Time</th>
                                    <th>Processed By</th>
                                    <th>Items Sold</th>
                                    <th>Payment Method</th>
                                    <th>Total Revenue</th>
                                    <th>COGS</th>
                                    <th>Gross Profit</th>
                                    <th>Profit Margin</th>
                                </tr>
                            </thead>

                            <tbody>
                                {records.map((sale) => {
                                    const hasCompleteCost =
                                        sale.has_complete_cost !== false &&
                                        isValidNumber(
                                            sale.cost_of_goods_sold
                                        );

                                    const grossProfit =
                                        hasCompleteCost
                                            ? sale.gross_profit
                                            : null;

                                    const profitMargin =
                                        hasCompleteCost
                                            ? sale.gross_profit_margin
                                            : null;

                                    return (
                                        <tr key={sale.id}>
                                            <td className="sales-transaction-number">
                                                <div className="sales-transaction-info">
                                                    <span>
                                                        {sale.transaction_number}
                                                    </span>

                                                    {!hasCompleteCost && (
                                                        <span
                                                            className="sales-incomplete-cost-label"
                                                            title="This transaction has incomplete inventory costing information."
                                                        >
                                                            <AlertCircle
                                                                size={12}
                                                                strokeWidth={1.8}
                                                                aria-hidden="true"
                                                            />

                                                            Incomplete costing
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            <td>
                                                {formatDateTime(
                                                    sale.completed_at ??
                                                        sale.created_at
                                                )}
                                            </td>

                                            <td>
                                                {sale.cashier ??
                                                    "Unknown"}
                                            </td>

                                            <td className="sales-quantity-cell">
                                                {formatNumber(
                                                    sale.total_quantity ??
                                                        sale.items_count ??
                                                        0
                                                )}
                                            </td>

                                            <td>
                                                {formatPaymentMethods(
                                                    sale.payment_methods
                                                )}
                                            </td>

                                            <td className="sales-amount">
                                                {formatFinancialValue(
                                                    sale.total_amount
                                                )}
                                            </td>

                                            <td
                                                className={`sales-cost-amount ${
                                                    !hasCompleteCost
                                                        ? "sales-value-unavailable"
                                                        : ""
                                                }`}
                                            >
                                                {hasCompleteCost
                                                    ? formatFinancialValue(
                                                          sale.cost_of_goods_sold
                                                      )
                                                    : "N/A"}
                                            </td>

                                            <td
                                                className={`sales-profit-amount ${getProfitClass(
                                                    grossProfit
                                                )}`}
                                            >
                                                {formatFinancialValue(
                                                    grossProfit
                                                )}
                                            </td>

                                            <td
                                                className={`sales-profit-margin ${getProfitClass(
                                                    profitMargin
                                                )}`}
                                            >
                                                {formatPercentage(
                                                    profitMargin
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <SalesPagination sales={sales} />
                </>
            )}
        </section>
    );
}