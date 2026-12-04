import React from "react";

import {
    Package,
    Wallet,
    AlertCircle,
    ImageOff,
} from "lucide-react";

import ProductInfo from "./ProductInfo";

import {
    formatCurrency,
    formatUnitCost,
    formatNumber,
    formatQuantity,
    formatStockStatus,
    getStockStatusClass,
    getValueClass,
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

function InventoryValuationRow({ product }) {
    return (
        <tr>
            <td>
                <ProductInfo product={product} />
            </td>

            <td className="inventory-report-category-cell">
                {product.category_name || "Uncategorized"}
            </td>

            <td className="inventory-report-quantity-cell">
                {formatQuantity(
                    product.quantity,
                    product.unit_of_measure
                )}
            </td>

            <td className="inventory-report-reorder-cell">
                {formatQuantity(
                    product.reorder_level,
                    product.unit_of_measure
                )}
            </td>

            <td className="inventory-report-cost-cell">
                {formatUnitCost(product.average_cost)}
            </td>

            <td className="inventory-report-price-cell">
                {formatCurrency(product.selling_price)}
            </td>

            <td className="inventory-report-amount-cell">
                {formatCurrency(product.stock_value)}
            </td>

            <td className="inventory-report-amount-cell">
                {formatCurrency(
                    product.potential_revenue
                )}
            </td>

            <td
                className={`inventory-report-profit-cell ${getValueClass(
                    product.potential_gross_profit
                )}`}
            >
                {formatCurrency(
                    product.potential_gross_profit
                )}
            </td>

            <td>
                <StockStatus product={product} />
            </td>
        </tr>
    );
}

export default function InventoryValuation({
    records = {},
    reportSummary = {},
    filters = {},
    children,
}) {
    const products = Array.isArray(records.data)
        ? records.data
        : [];

    const totalProducts =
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
            className="inventory-report-section inventory-report-valuation-section"
            aria-label="Inventory valuation report"
        >
            <div className="inventory-report-section-header">
                <div className="inventory-report-section-heading">
                    <div className="inventory-report-section-icon">
                        <Wallet
                            size={21}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>

                    <div>
                        <h2>Inventory Valuation Report</h2>

                        <p>
                            Current stock quantities,
                            acquisition costs, and potential
                            profitability.
                        </p>
                    </div>
                </div>

                <span className="inventory-report-record-count">
                    {formatNumber(totalProducts)}{" "}
                    {Number(totalProducts) === 1
                        ? "product"
                        : "products"}
                </span>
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
                            Complete inventory valuation
                            and potential gross profit
                            cannot be calculated until
                            these costs are available.
                        </p>
                    </div>
                </div>
            )}

            {hasRecords ? (
                <>
                    <div className="inventory-report-table-wrapper">
                        <table className="inventory-report-table inventory-report-valuation-table">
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
                                        Avg. Unit Cost
                                    </th>

                                    <th scope="col">
                                        Selling Price
                                    </th>

                                    <th scope="col">
                                        Inventory Value
                                    </th>

                                    <th scope="col">
                                        Potential Revenue
                                    </th>

                                    <th scope="col">
                                        Potential Gross Profit
                                    </th>

                                    <th scope="col">
                                        Status
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {products.map((product) => (
                                    <InventoryValuationRow
                                        key={product.id}
                                        product={product}
                                    />
                                ))}
                            </tbody>

                            <tfoot>
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="inventory-report-total-label"
                                    >
                                        Filtered Report Total
                                    </td>

                                    <td className="inventory-report-amount-cell">
                                        {formatCurrency(
                                            reportSummary.inventoryValue
                                        )}
                                    </td>

                                    <td className="inventory-report-amount-cell">
                                        {formatCurrency(
                                            reportSummary.potentialRevenue
                                        )}
                                    </td>

                                    <td
                                        className={`inventory-report-profit-cell ${getValueClass(
                                            reportSummary.potentialGrossProfit
                                        )}`}
                                    >
                                        {formatCurrency(
                                            reportSummary.potentialGrossProfit
                                        )}
                                    </td>

                                    <td />
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    <div className="inventory-report-valuation-totals">
                        <div className="inventory-report-total-item">
                            <span>
                                Total Inventory Value
                            </span>

                            <strong>
                                {formatCurrency(
                                    reportSummary.inventoryValue
                                )}
                            </strong>
                        </div>

                        <div className="inventory-report-total-item">
                            <span>Potential Revenue</span>

                            <strong>
                                {formatCurrency(
                                    reportSummary.potentialRevenue
                                )}
                            </strong>
                        </div>

                        <div className="inventory-report-total-item">
                            <span>
                                Potential Gross Profit
                            </span>

                            <strong
                                className={getValueClass(
                                    reportSummary.potentialGrossProfit
                                )}
                            >
                                {formatCurrency(
                                    reportSummary.potentialGrossProfit
                                )}
                            </strong>
                        </div>
                    </div>
                </>
            ) : (
                <div className="inventory-report-empty-state">
                    <div className="inventory-report-empty-icon">
                        {hasActiveFilters ? (
                            <ImageOff
                                size={27}
                                strokeWidth={1.6}
                                aria-hidden="true"
                            />
                        ) : (
                            <Package
                                size={27}
                                strokeWidth={1.6}
                                aria-hidden="true"
                            />
                        )}
                    </div>

                    <h3>
                        {hasActiveFilters
                            ? "No matching products"
                            : "No inventory records"}
                    </h3>

                    <p>
                        {hasActiveFilters
                            ? "Try adjusting your search or filters to find inventory records."
                            : "Inventory valuation will appear once products are available in the system."}
                    </p>
                </div>
            )}
        </section>
    );
}