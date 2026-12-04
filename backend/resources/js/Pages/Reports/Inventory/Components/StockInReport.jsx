import React from "react";

import {
    ArrowDownToLine,
    Receipt,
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
    formatStockQuantities,
    formatDate,
    formatDateRange,
    getValueClass,
} from "../Utils/formatters.js";

function ReceiptReference({ receipt }) {
    return (
        <div className="inventory-report-reference-info">
            <span className="inventory-report-reference-number">
                {receipt.reference_number || "—"}
            </span>

            {receipt.has_complete_cost === false && (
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
    );
}

function StockInRow({ receipt }) {
    return (
        <tr>
            <td>
                <ReceiptReference receipt={receipt} />
            </td>

            <td className="inventory-report-date-cell">
                {formatDate(receipt.received_at)}
            </td>

            <td>
                <ProductInfo product={receipt} />
            </td>

            <td className="inventory-report-supplier-cell">
                {receipt.supplier_name ||
                    "Unspecified supplier"}
            </td>

            <td className="inventory-report-quantity-cell inventory-report-value-positive">
                {formatQuantity(
                    receipt.quantity,
                    receipt.unit_of_measure
                )}
            </td>

            <td className="inventory-report-cost-cell">
                {formatCurrency(receipt.unit_cost)}
            </td>

            <td className="inventory-report-amount-cell">
                {formatCurrency(receipt.total_cost)}
            </td>

            <td className="inventory-report-cost-cell">
                {formatUnitCost(
                    receipt.average_cost_before
                )}
            </td>

            <td className="inventory-report-cost-cell">
                {formatUnitCost(
                    receipt.average_cost_after
                )}
            </td>

            <td className="inventory-report-processed-by">
                {receipt.processed_by || "—"}
            </td>

            <td className="inventory-report-reason-cell">
                <span title={receipt.reason || ""}>
                    {receipt.reason || "—"}
                </span>
            </td>
        </tr>
    );
}

export default function StockInReport({
    records = {},
    reportSummary = {},
    filters = {},
    children,
}) {
    const receipts = Array.isArray(records.data)
        ? records.data
        : [];

    const totalReceipts =
        records.total ?? receipts.length;

    const hasRecords = receipts.length > 0;

    const hasActiveFilters = Boolean(
        filters.search ||
        filters.category_id ||
        filters.supplier_id ||
        filters.date_from ||
        filters.date_to
    );

    const hasCompleteCost =
        reportSummary.hasCompleteCost !== false;

    const missingCostRecords =
        reportSummary.missingCostRecords ?? 0;

    const dateRange = formatDateRange(
        filters.date_from,
        filters.date_to
    );

    const totalPurchaseCost =
        reportSummary.totalCost;

    return (
        <section
            className="inventory-report-section inventory-report-stock-in-section"
            aria-label="Stock in report"
        >
            <div className="inventory-report-section-header">
                <div className="inventory-report-section-heading">
                    <div className="inventory-report-section-icon">
                        <ArrowDownToLine
                            size={21}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>

                    <div>
                        <h2>Stock In Report</h2>

                        <p>
                            Purchase receipts, suppliers,
                            received quantities, and
                            acquisition costs.
                        </p>
                    </div>
                </div>

                <div className="inventory-report-header-meta">
                    <span className="inventory-report-period-label">
                        {dateRange}
                    </span>

                    <span className="inventory-report-record-count">
                        {formatNumber(totalReceipts)}{" "}
                        {Number(totalReceipts) === 1
                            ? "receipt"
                            : "receipts"}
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
                            Incomplete purchase costing
                        </strong>

                        <p>
                            {formatNumber(
                                missingCostRecords
                            )}{" "}
                            {Number(missingCostRecords) === 1
                                ? "receipt has"
                                : "receipts have"}{" "}
                            missing acquisition costs.
                            The complete purchase cost
                            cannot be calculated until
                            these records are corrected.
                        </p>

                        <p>
                            Known purchase cost:{" "}
                            <strong>
                                {formatCurrency(
                                    reportSummary.knownTotalCost
                                )}
                            </strong>
                        </p>
                    </div>
                </div>
            )}

            {hasRecords ? (
                <>
                    <div className="inventory-report-table-wrapper">
                        <table className="inventory-report-table inventory-report-stock-in-table">
                            <thead>
                                <tr>
                                    <th scope="col">
                                        Reference Number
                                    </th>

                                    <th scope="col">
                                        Date Received
                                    </th>

                                    <th scope="col">
                                        Product
                                    </th>

                                    <th scope="col">
                                        Supplier
                                    </th>

                                    <th scope="col">
                                        Quantity Received
                                    </th>

                                    <th scope="col">
                                        Unit Cost
                                    </th>

                                    <th scope="col">
                                        Total Cost
                                    </th>

                                    <th scope="col">
                                        Previous Avg. Cost
                                    </th>

                                    <th scope="col">
                                        New Avg. Cost
                                    </th>

                                    <th scope="col">
                                        Processed By
                                    </th>

                                    <th scope="col">
                                        Remarks
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {receipts.map((receipt) => (
                                    <StockInRow
                                        key={receipt.id}
                                        receipt={receipt}
                                    />
                                ))}
                            </tbody>

                            <tfoot>
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="inventory-report-total-label"
                                    >
                                        Filtered Report Total
                                    </td>

                                    <td className="inventory-report-quantity-cell">
                                        {formatStockQuantities(
                                            reportSummary.stockQuantities
                                        )}
                                    </td>

                                    <td />

                                    <td
                                        className={`inventory-report-amount-cell ${
                                            totalPurchaseCost == null
                                                ? "inventory-report-value-unavailable"
                                                : ""
                                        }`}
                                    >
                                        {formatCurrency(
                                            totalPurchaseCost
                                        )}
                                    </td>

                                    <td colSpan={4} />
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    <div className="inventory-report-valuation-totals">
                        <div className="inventory-report-total-item">
                            <span>
                                Total Quantity Received
                            </span>

                            <strong>
                                {formatStockQuantities(
                                    reportSummary.stockQuantities
                                )}
                            </strong>
                        </div>

                        <div className="inventory-report-total-item">
                            <span>
                                Unique Products Received
                            </span>

                            <strong>
                                {formatNumber(
                                    reportSummary.totalProducts
                                )}
                            </strong>
                        </div>

                        <div className="inventory-report-total-item">
                            <span>
                                Total Purchase Cost
                            </span>

                            <strong
                                className={
                                    totalPurchaseCost == null
                                        ? getValueClass(null)
                                        : "inventory-report-value-default"
                                }
                            >
                                {formatCurrency(
                                    totalPurchaseCost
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
                            <Receipt
                                size={27}
                                strokeWidth={1.6}
                                aria-hidden="true"
                            />
                        )}
                    </div>

                    <h3>
                        {hasActiveFilters
                            ? "No matching purchase receipts"
                            : "No stock in records"}
                    </h3>

                    <p>
                        {hasActiveFilters
                            ? "Try adjusting your search, supplier, category, or date range."
                            : "Purchase receipts will appear here once stock in transactions are recorded."}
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
                        Historical acquisition costing
                    </strong>

                    <p>
                        Unit costs and total purchase
                        costs are based on the original
                        stock in receipts. The previous
                        and new average costs represent
                        the weighted average acquisition
                        cost before and after each
                        recorded purchase. Subsequent
                        purchases do not change these
                        historical values.
                    </p>
                </div>
            </div>
        </section>
    );
}