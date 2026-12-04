import React from "react";

import {
    ArrowUpFromLine,
    PackageMinus,
    SearchX,
    AlertCircle,
    Info,
} from "lucide-react";

import ProductInfo from "./ProductInfo";

import {
    formatCurrency,
    formatUnitCost,
    formatNumber,
    formatQuantity,
    formatSignedQuantity,
    formatStockQuantities,
    formatDateTime,
    formatDateRange,
} from "../Utils/formatters.js";

function StockOutRow({ movement }) {
    return (
        <tr>
            <td>
                <div className="inventory-report-reference-info">
                    <span className="inventory-report-reference-number">
                        #{movement.id}
                    </span>

                    {movement.has_complete_cost === false && (
                        <span className="inventory-report-incomplete-cost">
                            <AlertCircle
                                size={12}
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />

                            Incomplete Cost
                        </span>
                    )}
                </div>
            </td>

            <td className="inventory-report-date-cell">
                {formatDateTime(movement.created_at)}
            </td>

            <td>
                <ProductInfo product={movement} />
            </td>

            <td className="inventory-report-category-cell">
                {movement.category_name ||
                    "Uncategorized"}
            </td>

            <td className="inventory-report-quantity-cell">
                {formatQuantity(
                    movement.quantity_before,
                    movement.unit_of_measure
                )}
            </td>

            <td className="inventory-report-quantity-cell inventory-report-value-negative">
                {formatSignedQuantity(
                    movement.quantity_change,
                    movement.unit_of_measure
                )}
            </td>

            <td className="inventory-report-quantity-cell">
                {formatQuantity(
                    movement.quantity_after,
                    movement.unit_of_measure
                )}
            </td>

            <td className="inventory-report-cost-cell">
                {formatUnitCost(movement.unit_cost)}
            </td>

            <td className="inventory-report-amount-cell">
                {formatCurrency(movement.total_cost)}
            </td>

            <td className="inventory-report-reason-cell">
                <span title={movement.reason || ""}>
                    {movement.reason || "—"}
                </span>
            </td>

            <td className="inventory-report-processed-by">
                {movement.processed_by || "—"}
            </td>
        </tr>
    );
}

export default function StockOutReport({
    records = {},
    reportSummary = {},
    filters = {},
    children,
}) {
    const movements = Array.isArray(records.data)
        ? records.data
        : [];

    const totalRecords =
        records.total ?? movements.length;

    const hasRecords = movements.length > 0;

    const hasActiveFilters = Boolean(
        filters.search ||
        filters.category_id ||
        filters.date_from ||
        filters.date_to
    );

    const hasCompleteCost =
        reportSummary.hasCompleteCost !== false;

    const missingCostRecords =
        reportSummary.missingCostRecords ?? 0;

    const totalDeductionCost =
        reportSummary.stockOutCost;

    const dateRange = formatDateRange(
        filters.date_from,
        filters.date_to
    );

    return (
        <section
            className="inventory-report-section inventory-report-stock-out-section"
            aria-label="Stock out report"
        >
            <div className="inventory-report-section-header">
                <div className="inventory-report-section-heading">
                    <div className="inventory-report-section-icon">
                        <ArrowUpFromLine
                            size={21}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>

                    <div>
                        <h2>Stock Out Report</h2>

                        <p>
                            Non-sale inventory deductions,
                            affected products, and
                            historical deduction costs.
                        </p>
                    </div>
                </div>

                <div className="inventory-report-header-meta">
                    <span className="inventory-report-period-label">
                        {dateRange}
                    </span>

                    <span className="inventory-report-record-count">
                        {formatNumber(totalRecords)}{" "}
                        {Number(totalRecords) === 1
                            ? "record"
                            : "records"}
                    </span>
                </div>
            </div>

            {children}

            {!hasCompleteCost && (
                <div
                    className="inventory-report-warning"
                    role="alert"
                >
                    <AlertCircle
                        size={18}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />

                    <div>
                        <strong>
                            Incomplete deduction costing
                        </strong>

                        <p>
                            {formatNumber(
                                missingCostRecords
                            )}{" "}
                            {Number(missingCostRecords) === 1
                                ? "record has"
                                : "records have"}{" "}
                            missing historical costs.
                            The complete deduction cost
                            cannot be calculated until
                            these costs are available.
                        </p>

                        <p>
                            Known deduction cost:{" "}
                            <strong>
                                {formatCurrency(
                                    reportSummary.knownOutgoingCost
                                )}
                            </strong>
                        </p>
                    </div>
                </div>
            )}

            {hasRecords ? (
                <>
                    <div className="inventory-report-table-wrapper">
                        <table className="inventory-report-table inventory-report-stock-out-table">
                            <thead>
                                <tr>
                                    <th scope="col">
                                        Movement ID
                                    </th>

                                    <th scope="col">
                                        Date & Time
                                    </th>

                                    <th scope="col">
                                        Product
                                    </th>

                                    <th scope="col">
                                        Category
                                    </th>

                                    <th scope="col">
                                        Previous Stock
                                    </th>

                                    <th scope="col">
                                        Quantity Deducted
                                    </th>

                                    <th scope="col">
                                        Remaining Stock
                                    </th>

                                    <th scope="col">
                                        Unit Cost
                                    </th>

                                    <th scope="col">
                                        Deduction Cost
                                    </th>

                                    <th scope="col">
                                        Reason
                                    </th>

                                    <th scope="col">
                                        Processed By
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {movements.map((movement) => (
                                    <StockOutRow
                                        key={movement.id}
                                        movement={movement}
                                    />
                                ))}
                            </tbody>

                            <tfoot>
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="inventory-report-total-label"
                                    >
                                        Filtered Report Total
                                    </td>

                                    <td className="inventory-report-quantity-cell">
                                        {formatStockQuantities(
                                            reportSummary.stockQuantities,
                                            "outgoingQuantity"
                                        )}
                                    </td>

                                    <td colSpan={2} />

                                    <td
                                        className={`inventory-report-amount-cell ${
                                            totalDeductionCost == null
                                                ? "inventory-report-value-unavailable"
                                                : ""
                                        }`}
                                    >
                                        {formatCurrency(
                                            totalDeductionCost
                                        )}
                                    </td>

                                    <td colSpan={2} />
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    <div className="inventory-report-valuation-totals">
                        <div className="inventory-report-total-item">
                            <span>
                                Total Quantity Deducted
                            </span>

                            <strong>
                                {formatStockQuantities(
                                    reportSummary.stockQuantities,
                                    "outgoingQuantity"
                                )}
                            </strong>
                        </div>

                        <div className="inventory-report-total-item">
                            <span>Affected Products</span>

                            <strong>
                                {formatNumber(
                                    reportSummary.totalProducts
                                )}
                            </strong>
                        </div>

                        <div className="inventory-report-total-item">
                            <span>
                                Total Deduction Cost
                            </span>

                            <strong
                                className={
                                    totalDeductionCost == null
                                        ? "inventory-report-value-unavailable"
                                        : "inventory-report-value-negative"
                                }
                            >
                                {formatCurrency(
                                    totalDeductionCost
                                )}
                            </strong>
                        </div>
                    </div>
                </>
            ) : (
                <div className="inventory-report-empty-state">
                    <div className="inventory-report-empty-icon">
                        {hasActiveFilters ? (
                            <SearchX
                                size={27}
                                strokeWidth={1.6}
                                aria-hidden="true"
                            />
                        ) : (
                            <PackageMinus
                                size={27}
                                strokeWidth={1.6}
                                aria-hidden="true"
                            />
                        )}
                    </div>

                    <h3>
                        {hasActiveFilters
                            ? "No matching stock out records"
                            : "No stock out records"}
                    </h3>

                    <p>
                        {hasActiveFilters
                            ? "Try adjusting your search, category, or selected date range."
                            : "Non-sale inventory deductions will appear here once stock out transactions are recorded."}
                    </p>
                </div>
            )}

            <div className="inventory-report-note">
                <Info
                    size={17}
                    strokeWidth={1.8}
                    aria-hidden="true"
                />

                <div>
                    <strong>
                        Historical deduction costing
                    </strong>

                    <p>
                        Deduction costs are based on the
                        weighted average acquisition cost
                        recorded at the time of each stock
                        out transaction. This report
                        excludes POS sales and does not
                        recalculate historical costs using
                        current product prices.
                    </p>
                </div>
            </div>
        </section>
    );
}