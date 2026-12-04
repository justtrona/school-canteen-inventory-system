import React from "react";

import {
    AlertTriangle,
    AlertCircle,
    PackageCheck,
    SearchX,
    Info,
} from "lucide-react";

import ProductInfo from "./ProductInfo";

import {
    formatCurrency,
    formatUnitCost,
    formatNumber,
    formatQuantity,
    formatStockQuantities,
    formatStockStatus,
    getStockStatusClass,
    toNumber,
} from "../Utils/formatters.js";

function StockStatus({ product }) {
    return (
        <span
            className={`inventory-report-status ${getStockStatusClass(
                product.status
            )}`}
        >
            <span className="inventory-report-status-dot" />

            {product.status_label ||
                formatStockStatus(product.status)}
        </span>
    );
}

function StockLevel({ product }) {
    const quantity = toNumber(product.quantity);

    const reorderLevel = toNumber(
        product.reorder_level
    );

    const isOutOfStock =
        product.status === "out-of-stock";

    const isLowStock =
        product.status === "low-stock";

    const percentage =
        quantity !== null &&
        reorderLevel !== null &&
        reorderLevel > 0
            ? Math.min(
                  100,
                  Math.max(
                      0,
                      (quantity / reorderLevel) * 100
                  )
              )
            : 0;

    const stockLevelClass = isOutOfStock
        ? "inventory-report-stock-level-out"
        : isLowStock
        ? "inventory-report-stock-level-low"
        : "inventory-report-stock-level-normal";

    return (
        <div className="inventory-report-stock-level">
            <div className="inventory-report-stock-level-label">
                <strong
                    className={
                        isOutOfStock
                            ? "inventory-report-value-negative"
                            : isLowStock
                            ? "inventory-report-value-warning"
                            : "inventory-report-value-default"
                    }
                >
                    {formatQuantity(
                        product.quantity,
                        product.unit_of_measure
                    )}
                </strong>

                <span>
                    /{" "}
                    {formatQuantity(
                        product.reorder_level,
                        product.unit_of_measure
                    )}
                </span>
            </div>

            {reorderLevel !== null &&
                reorderLevel > 0 && (
                    <div
                        className="inventory-report-stock-level-track"
                        role="progressbar"
                        aria-label={`Stock relative to reorder level for ${
                            product.name || "product"
                        }`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(
                            percentage
                        )}
                    >
                        <div
                            className={`inventory-report-stock-level-fill ${stockLevelClass}`}
                            style={{
                                width: `${percentage}%`,
                            }}
                        />
                    </div>
                )}
        </div>
    );
}

function RestockPriority({ product }) {
    const isOutOfStock =
        product.status === "out-of-stock";

    const isLowStock =
        product.status === "low-stock";

    if (isOutOfStock) {
        return (
            <span className="inventory-report-priority inventory-report-priority-high">
                <AlertCircle
                    size={14}
                    strokeWidth={1.8}
                    aria-hidden="true"
                />

                High
            </span>
        );
    }

    if (isLowStock) {
        return (
            <span className="inventory-report-priority inventory-report-priority-medium">
                <AlertTriangle
                    size={14}
                    strokeWidth={1.8}
                    aria-hidden="true"
                />

                Medium
            </span>
        );
    }

    return (
        <span className="inventory-report-priority inventory-report-priority-normal">
            Normal
        </span>
    );
}

function StockAlertRow({ product }) {
    const shortage = toNumber(
        product.quantity_to_reorder_level
    );

    const shortageClass =
        shortage !== null && shortage > 0
            ? "inventory-report-value-warning"
            : "inventory-report-value-default";

    return (
        <tr>
            <td>
                <ProductInfo product={product} />
            </td>

            <td className="inventory-report-category-cell">
                {product.category_name ||
                    "Uncategorized"}
            </td>

            <td className="inventory-report-stock-level-cell">
                <StockLevel product={product} />
            </td>

            <td className="inventory-report-reorder-cell">
                {formatQuantity(
                    product.reorder_level,
                    product.unit_of_measure
                )}
            </td>

            <td
                className={`inventory-report-quantity-cell ${shortageClass}`}
            >
                {formatQuantity(
                    product.quantity_to_reorder_level,
                    product.unit_of_measure
                )}
            </td>

            <td className="inventory-report-cost-cell">
                {formatUnitCost(
                    product.average_cost
                )}
            </td>

            <td className="inventory-report-price-cell">
                {formatCurrency(
                    product.selling_price
                )}
            </td>

            <td className="inventory-report-amount-cell">
                {formatCurrency(
                    product.stock_value
                )}
            </td>

            <td>
                <StockStatus product={product} />
            </td>

            <td>
                <RestockPriority product={product} />
            </td>
        </tr>
    );
}

function AlertSummary({ summary }) {
    return (
        <div className="inventory-report-alert-summary">
            <div className="inventory-report-alert-summary-item">
                <div className="inventory-report-alert-summary-icon inventory-report-icon-orange">
                    <AlertTriangle
                        size={20}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />
                </div>

                <div>
                    <span>Low Stock Products</span>

                    <strong className="inventory-report-value-warning">
                        {formatNumber(
                            summary.lowStockProducts
                        )}
                    </strong>

                    <small>
                        At or below reorder level
                    </small>
                </div>
            </div>

            <div className="inventory-report-alert-summary-item">
                <div className="inventory-report-alert-summary-icon inventory-report-icon-red">
                    <AlertCircle
                        size={20}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />
                </div>

                <div>
                    <span>Out of Stock Products</span>

                    <strong className="inventory-report-value-negative">
                        {formatNumber(
                            summary.outOfStockProducts
                        )}
                    </strong>

                    <small>
                        No available stock
                    </small>
                </div>
            </div>
        </div>
    );
}

export default function StockAlerts({
    records = {},
    reportSummary = {},
    filters = {},
    children,
}) {
    const products = Array.isArray(records.data)
        ? records.data
        : [];

    const totalRecords =
        records.total ?? products.length;

    const hasRecords = products.length > 0;

    const hasActiveFilters = Boolean(
        filters.search ||
        filters.category_id ||
        filters.status
    );

    const hasCompleteCost =
        reportSummary.hasCompleteCost !== false;

    const missingCostProducts =
        reportSummary.missingCostProducts ?? 0;

    return (
        <section
            className="inventory-report-section inventory-report-stock-alerts-section"
            aria-label="Stock alerts report"
        >
            <div className="inventory-report-section-header">
                <div className="inventory-report-section-heading">
                    <div className="inventory-report-section-icon inventory-report-section-icon-warning">
                        <AlertTriangle
                            size={21}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>

                    <div>
                        <h2>Stock Alerts Report</h2>

                        <p>
                            Monitor low-stock and
                            out-of-stock products
                            requiring replenishment.
                        </p>
                    </div>
                </div>

                <div className="inventory-report-header-meta">
                    <span className="inventory-report-period-label">
                        Current Inventory
                    </span>

                    <span className="inventory-report-record-count">
                        {formatNumber(totalRecords)}{" "}
                        {Number(totalRecords) === 1
                            ? "alert"
                            : "alerts"}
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
                            Incomplete inventory costing
                        </strong>

                        <p>
                            {formatNumber(
                                missingCostProducts
                            )}{" "}
                            stocked{" "}
                            {Number(missingCostProducts) === 1
                                ? "product has"
                                : "products have"}{" "}
                            missing acquisition costs.
                            The complete remaining
                            inventory value cannot be
                            calculated until these costs
                            are available.
                        </p>

                        <p>
                            Known inventory value:{" "}
                            <strong>
                                {formatCurrency(
                                    reportSummary.knownInventoryValue
                                )}
                            </strong>
                        </p>
                    </div>
                </div>
            )}

            {hasRecords ? (
                <>
                    <AlertSummary
                        summary={reportSummary}
                    />

                    <div className="inventory-report-table-wrapper">
                        <table className="inventory-report-table inventory-report-stock-alerts-table">
                            <thead>
                                <tr>
                                    <th scope="col">
                                        Product
                                    </th>

                                    <th scope="col">
                                        Category
                                    </th>

                                    <th scope="col">
                                        Current Stock
                                    </th>

                                    <th scope="col">
                                        Reorder Level
                                    </th>

                                    <th scope="col">
                                        Shortage to Reorder Level
                                    </th>

                                    <th scope="col">
                                        Avg. Unit Cost
                                    </th>

                                    <th scope="col">
                                        Selling Price
                                    </th>

                                    <th scope="col">
                                        Remaining Stock Value
                                    </th>

                                    <th scope="col">
                                        Status
                                    </th>

                                    <th scope="col">
                                        Restock Priority
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {products.map((product) => (
                                    <StockAlertRow
                                        key={product.id}
                                        product={product}
                                    />
                                ))}
                            </tbody>

                            <tfoot>
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="inventory-report-total-label"
                                    >
                                        Filtered Report Total
                                    </td>

                                    <td className="inventory-report-amount-cell">
                                        {formatCurrency(
                                            reportSummary.inventoryValue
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
                                Total Affected Products
                            </span>

                            <strong>
                                {formatNumber(
                                    reportSummary.stockAlertProducts
                                )}
                            </strong>
                        </div>

                        <div className="inventory-report-total-item">
                            <span>
                                Remaining Stock Quantity
                            </span>

                            <strong>
                                {formatStockQuantities(
                                    reportSummary.stockQuantities
                                )}
                            </strong>
                        </div>

                        <div className="inventory-report-total-item">
                            <span>
                                Remaining Inventory Value
                            </span>

                            <strong
                                className={
                                    hasCompleteCost
                                        ? "inventory-report-value-default"
                                        : "inventory-report-value-unavailable"
                                }
                            >
                                {formatCurrency(
                                    reportSummary.inventoryValue
                                )}
                            </strong>
                        </div>
                    </div>
                </>
            ) : (
                <div className="inventory-report-empty-state">
                    <div
                        className={`inventory-report-empty-icon ${
                            !hasActiveFilters
                                ? "inventory-report-empty-icon-success"
                                : ""
                        }`}
                    >
                        {hasActiveFilters ? (
                            <SearchX
                                size={27}
                                strokeWidth={1.6}
                                aria-hidden="true"
                            />
                        ) : (
                            <PackageCheck
                                size={27}
                                strokeWidth={1.6}
                                aria-hidden="true"
                            />
                        )}
                    </div>

                    <h3>
                        {hasActiveFilters
                            ? "No matching stock alerts"
                            : "No stock alerts"}
                    </h3>

                    <p>
                        {hasActiveFilters
                            ? "Try adjusting your search, category, or stock status filter."
                            : "There are currently no low-stock or out-of-stock products requiring attention."}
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
                        Stock alert classification
                    </strong>

                    <p>
                        Products with zero available stock
                        are classified as out of stock.
                        Products with positive stock
                        quantities at or below their
                        reorder levels are classified
                        as low stock.
                    </p>

                    <p>
                        The shortage indicates the
                        additional quantity required to
                        reach the reorder level. It does
                        not represent a recommended
                        purchase quantity. Actual
                        replenishment quantities should
                        consider expected demand,
                        supplier lead times, and
                        available budget.
                    </p>
                </div>
            </div>
        </section>
    );
}