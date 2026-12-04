import React from "react";

import {
    ArrowLeftRight,
    ArrowDownToLine,
    ArrowUpFromLine,
    ShoppingBag,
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
    formatMovementType,
    getMovementTypeClass,
    getQuantityChangeClass,
    getValueClass,
} from "../Utils/formatters.js";

function MovementType({ movement }) {
    const type = movement.type;

    const Icon = (() => {
        switch (type) {
            case "stock_in":
            case "in":
                return ArrowDownToLine;

            case "stock_out":
            case "out":
                return ArrowUpFromLine;

            case "sale":
                return ShoppingBag;

            default:
                return ArrowLeftRight;
        }
    })();

    return (
        <span
            className={`inventory-report-movement-badge ${getMovementTypeClass(
                type
            )}`}
        >
            <Icon
                size={13}
                strokeWidth={1.8}
                aria-hidden="true"
            />

            {movement.type_label ||
                formatMovementType(type)}
        </span>
    );
}

function MovementReference({ movement }) {
    const referenceType = movement.reference_type;

    const referenceId = movement.reference_id;

    const referenceLabel = referenceType
        ? String(referenceType)
            .replace(/_/g, " ")
            .replace(/\b\w/g, (character) =>
                character.toUpperCase()
            )
        : "";

    return (
        <div className="inventory-report-reference-info">
            <span className="inventory-report-reference-number">
                #{movement.id}
            </span>

            {referenceId != null && (
                <span className="inventory-report-reference-detail">
                    {referenceLabel || "Reference"}{" "}
                    #{referenceId}
                </span>
            )}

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
    );
}

function StockMovementRow({ movement }) {
    return (
        <tr>
            <td>
                <MovementReference movement={movement} />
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

            <td>
                <MovementType movement={movement} />
            </td>

            <td className="inventory-report-quantity-cell">
                {formatQuantity(
                    movement.quantity_before,
                    movement.unit_of_measure
                )}
            </td>

            <td
                className={`inventory-report-quantity-cell ${getQuantityChangeClass(
                    movement.quantity_change
                )}`}
            >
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

            <td className="inventory-report-cost-cell">
                {formatUnitCost(
                    movement.average_cost_before
                )}
            </td>

            <td className="inventory-report-cost-cell">
                {formatUnitCost(
                    movement.average_cost_after
                )}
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

function MovementTotals({ summary }) {
    return (
        <>
            <div className="inventory-report-movement-totals">
                <div className="inventory-report-total-item">
                    <span>Total Incoming Quantity</span>

                    <strong className="inventory-report-value-positive">
                        {formatStockQuantities(
                            summary.stockQuantities,
                            "incomingQuantity"
                        )}
                    </strong>
                </div>

                <div className="inventory-report-total-item">
                    <span>Total Outgoing Quantity</span>

                    <strong className="inventory-report-value-negative">
                        {formatStockQuantities(
                            summary.stockQuantities,
                            "outgoingQuantity"
                        )}
                    </strong>
                </div>

                <div className="inventory-report-total-item">
                    <span>Net Quantity Change</span>

                    <strong>
                        {formatStockQuantities(
                            summary.stockQuantities,
                            "netQuantity"
                        )}
                    </strong>
                </div>
            </div>

            <div className="inventory-report-valuation-totals">
                <div className="inventory-report-total-item">
                    <span>Total Incoming Cost</span>

                    <strong
                        className={
                            summary.incomingCost == null
                                ? "inventory-report-value-unavailable"
                                : "inventory-report-value-positive"
                        }
                    >
                        {formatCurrency(
                            summary.incomingCost
                        )}
                    </strong>
                </div>

                <div className="inventory-report-total-item">
                    <span>Total Outgoing Cost</span>

                    <strong
                        className={
                            summary.outgoingCost == null
                                ? "inventory-report-value-unavailable"
                                : "inventory-report-value-negative"
                        }
                    >
                        {formatCurrency(
                            summary.outgoingCost
                        )}
                    </strong>
                </div>

                <div className="inventory-report-total-item">
                    <span>Net Inventory Cost Change</span>

                    <strong
                        className={getValueClass(
                            summary.netInventoryCostChange
                        )}
                    >
                        {formatCurrency(
                            summary.netInventoryCostChange
                        )}
                    </strong>
                </div>
            </div>
        </>
    );
}

export default function StockMovementReport({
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
        filters.movement_type ||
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

    return (
        <section
            className="inventory-report-section inventory-report-stock-movement-section"
            aria-label="Stock movement report"
        >
            <div className="inventory-report-section-header">
                <div className="inventory-report-section-heading">
                    <div className="inventory-report-section-icon">
                        <ArrowLeftRight
                            size={21}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>

                    <div>
                        <h2>Stock Movement Report</h2>

                        <p>
                            Complete inventory additions,
                            deductions, and POS sale
                            movements.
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
                            ? "movement"
                            : "movements"}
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
                            Incomplete movement costing
                        </strong>

                        <p>
                            {formatNumber(
                                missingCostRecords
                            )}{" "}
                            {Number(missingCostRecords) === 1
                                ? "movement has"
                                : "movements have"}{" "}
                            missing historical costs.
                            Complete financial totals
                            cannot be calculated until
                            these costs are available.
                        </p>

                        <p>
                            Known incoming cost:{" "}
                            <strong>
                                {formatCurrency(
                                    reportSummary.knownIncomingCost
                                )}
                            </strong>
                        </p>

                        <p>
                            Known outgoing cost:{" "}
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
                        <table className="inventory-report-table inventory-report-stock-movement-table">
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
                                        Movement Type
                                    </th>

                                    <th scope="col">
                                        Previous Stock
                                    </th>

                                    <th scope="col">
                                        Quantity Change
                                    </th>

                                    <th scope="col">
                                        Remaining Stock
                                    </th>

                                    <th scope="col">
                                        Unit Cost
                                    </th>

                                    <th scope="col">
                                        Movement Cost
                                    </th>

                                    <th scope="col">
                                        Previous Avg. Cost
                                    </th>

                                    <th scope="col">
                                        New Avg. Cost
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
                                    <StockMovementRow
                                        key={movement.id}
                                        movement={movement}
                                    />
                                ))}
                            </tbody>

                            <tfoot>
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="inventory-report-total-label"
                                    >
                                        Filtered Report Net Change
                                    </td>

                                    <td className="inventory-report-quantity-cell">
                                        {formatStockQuantities(
                                            reportSummary.stockQuantities,
                                            "netQuantity"
                                        )}
                                    </td>

                                    <td colSpan={2} />

                                    <td
                                        className={`inventory-report-amount-cell ${getValueClass(
                                            reportSummary.netInventoryCostChange
                                        )}`}
                                    >
                                        {formatCurrency(
                                            reportSummary.netInventoryCostChange
                                        )}
                                    </td>

                                    <td colSpan={4} />
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    <MovementTotals
                        summary={reportSummary}
                    />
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
                            <ArrowLeftRight
                                size={27}
                                strokeWidth={1.6}
                                aria-hidden="true"
                            />
                        )}
                    </div>

                    <h3>
                        {hasActiveFilters
                            ? "No matching stock movements"
                            : "No stock movements"}
                    </h3>

                    <p>
                        {hasActiveFilters
                            ? "Try adjusting your search, category, movement type, or selected date range."
                            : "Inventory movements will appear here once stock in, stock out, or POS sale transactions are recorded."}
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
                        Inventory movement costing
                    </strong>

                    <p>
                        Positive quantities represent stock
                        additions, while negative quantities
                        represent inventory deductions.
                        Movement costs are based on the
                        historical acquisition costs recorded
                        for each transaction. Net inventory
                        cost change is calculated as incoming
                        cost less outgoing cost and does not
                        represent sales revenue or realized
                        profit.
                    </p>
                </div>
            </div>
        </section>
    );
}