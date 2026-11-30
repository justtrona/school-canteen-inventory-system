import React, { useMemo, useState } from "react";

import {
    Package,
    Search,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    AlertCircle,
    Info,
} from "lucide-react";

import {
    formatCurrency,
    formatNumber,
    formatPercentage,
    getProfitClass,
    toNumber,
} from "../Utils/formatters.js";

const columns = [
    {
        key: "productName",
        label: "Product",
    },
    {
        key: "quantitySold",
        label: "Quantity Sold",
    },
    {
        key: "transactions",
        label: "Transactions",
    },
    {
        key: "revenue",
        label: "Revenue",
    },
    {
        key: "costOfGoodsSold",
        label: "COGS",
    },
    {
        key: "grossProfit",
        label: "Gross Profit",
    },
    {
        key: "grossProfitMargin",
        label: "Profit Margin",
    },
];

function SortIcon({ active, direction }) {
    if (!active) {
        return (
            <ArrowUpDown
                size={13}
                strokeWidth={1.8}
                aria-hidden="true"
            />
        );
    }

    return direction === "asc" ? (
        <ArrowUp
            size={13}
            strokeWidth={1.8}
            aria-hidden="true"
        />
    ) : (
        <ArrowDown
            size={13}
            strokeWidth={1.8}
            aria-hidden="true"
        />
    );
}

export default function ProductPerformance({
    products = [],
}) {
    const records = Array.isArray(products)
        ? products
        : [];

    const [search, setSearch] = useState("");

    const [sortConfig, setSortConfig] = useState({
        key: "quantitySold",
        direction: "desc",
    });

    const normalizedSearch =
        search.trim().toLowerCase();

    const filteredProducts = useMemo(() => {
        const filtered = records.filter((product) => {
            if (!normalizedSearch) {
                return true;
            }

            const name = String(
                product.productName ?? ""
            ).toLowerCase();

            const sku = String(
                product.productSku ?? ""
            ).toLowerCase();

            return (
                name.includes(normalizedSearch) ||
                sku.includes(normalizedSearch)
            );
        });

        return [...filtered].sort((a, b) => {
            const { key, direction } = sortConfig;

            const multiplier =
                direction === "asc" ? 1 : -1;

            if (key === "productName") {
                return (
                    String(a.productName ?? "")
                        .localeCompare(
                            String(b.productName ?? "")
                        ) * multiplier
                );
            }

            const first = toNumber(a[key]);
            const second = toNumber(b[key]);

            if (
                first === null &&
                second === null
            ) {
                return String(
                    a.productName ?? ""
                ).localeCompare(
                    String(b.productName ?? "")
                );
            }

            if (first === null) {
                return 1;
            }

            if (second === null) {
                return -1;
            }

            if (first === second) {
                return String(
                    a.productName ?? ""
                ).localeCompare(
                    String(b.productName ?? "")
                );
            }

            return (
                (first - second) *
                multiplier
            );
        });
    }, [
        records,
        normalizedSearch,
        sortConfig,
    ]);

    const hasIncompleteCost = records.some(
        (product) =>
            product.hasCompleteCost === false ||
            toNumber(product.costOfGoodsSold) === null
    );

    const beforeOrderDiscounts = records.some(
        (product) =>
            product.beforeOrderDiscounts === true
    );

    const handleSort = (key) => {
        setSortConfig((previous) => {
            if (previous.key === key) {
                return {
                    key,

                    direction:
                        previous.direction === "asc"
                            ? "desc"
                            : "asc",
                };
            }

            return {
                key,

                direction:
                    key === "productName"
                        ? "asc"
                        : "desc",
            };
        });
    };

    const clearSearch = () => {
        setSearch("");
    };

    return (
        <section className="sales-product-section">
            <div className="sales-product-header">
                <div className="sales-section-heading">
                    <div className="sales-section-icon">
                        <Package
                            size={20}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>

                    <div>
                        <h2>
                            Product Sales Performance
                        </h2>

                        <p>
                            Monitor product revenue,
                            quantities sold, inventory
                            costs, and profitability.
                        </p>
                    </div>
                </div>

                <span className="sales-product-count">
                    {formatNumber(records.length)}{" "}
                    {records.length === 1
                        ? "Product"
                        : "Products"}
                </span>
            </div>

            {records.length > 0 && (
                <div className="sales-product-toolbar">
                    <div className="sales-product-search">
                        <Search
                            size={16}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) =>
                                setSearch(
                                    event.target.value
                                )
                            }
                            placeholder="Search product or SKU..."
                            aria-label="Search product sales performance"
                            maxLength={100}
                        />
                    </div>

                    {search !== "" && (
                        <button
                            type="button"
                            className="sales-clear-button"
                            onClick={clearSearch}
                        >
                            Clear
                        </button>
                    )}

                    <span className="sales-product-result-count">
                        Showing{" "}
                        {formatNumber(
                            filteredProducts.length
                        )}{" "}
                        of{" "}
                        {formatNumber(records.length)}{" "}
                        products
                    </span>
                </div>
            )}

            {filteredProducts.length === 0 ? (
                <div className="sales-empty-state">
                    <div className="sales-empty-icon">
                        <Package
                            size={28}
                            strokeWidth={1.5}
                            aria-hidden="true"
                        />
                    </div>

                    <h3>
                        {normalizedSearch
                            ? "No matching products"
                            : "No product sales"}
                    </h3>

                    <p>
                        {normalizedSearch
                            ? "No products match your current search."
                            : "Product sales performance will appear when completed transactions are recorded within the selected reporting period."}
                    </p>
                </div>
            ) : (
                <div className="sales-product-table-wrapper">
                    <table className="sales-product-table">
                        <thead>
                            <tr>
                                {columns.map((column) => {
                                    const isActive =
                                        sortConfig.key ===
                                        column.key;

                                    return (
                                        <th
                                            key={column.key}
                                            scope="col"
                                            aria-sort={
                                                isActive
                                                    ? sortConfig.direction ===
                                                      "asc"
                                                        ? "ascending"
                                                        : "descending"
                                                    : "none"
                                            }
                                        >
                                            <button
                                                type="button"
                                                className={`sales-product-sort-button ${
                                                    isActive
                                                        ? "active"
                                                        : ""
                                                }`}
                                                onClick={() =>
                                                    handleSort(
                                                        column.key
                                                    )
                                                }
                                            >
                                                <span>
                                                    {
                                                        column.label
                                                    }
                                                </span>

                                                <SortIcon
                                                    active={
                                                        isActive
                                                    }
                                                    direction={
                                                        sortConfig.direction
                                                    }
                                                />
                                            </button>
                                        </th>
                                    );
                                })}
                            </tr>
                        </thead>

                        <tbody>
                            {filteredProducts.map(
                                (product) => {
                                    const hasCompleteCost =
                                        product.hasCompleteCost !==
                                            false &&
                                        toNumber(
                                            product.costOfGoodsSold
                                        ) !== null;

                                    const grossProfit =
                                        hasCompleteCost
                                            ? product.grossProfit
                                            : null;

                                    const grossProfitMargin =
                                        hasCompleteCost
                                            ? product.grossProfitMargin
                                            : null;

                                    return (
                                        <tr
                                            key={
                                                product.productId
                                            }
                                        >
                                            <td>
                                                <div className="sales-product-info">
                                                    <div className="sales-product-icon">
                                                        <Package
                                                            size={18}
                                                            strokeWidth={1.7}
                                                            aria-hidden="true"
                                                        />
                                                    </div>

                                                    <div className="sales-product-details">
                                                        <span className="sales-product-name">
                                                            {product.productName ||
                                                                "Unknown Product"}
                                                        </span>

                                                        <span className="sales-product-sku">
                                                            {product.productSku ||
                                                                "—"}
                                                        </span>

                                                        {!hasCompleteCost && (
                                                            <span className="sales-incomplete-cost-label">
                                                                <AlertCircle
                                                                    size={12}
                                                                    strokeWidth={1.8}
                                                                    aria-hidden="true"
                                                                />

                                                                Incomplete costing
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="sales-product-quantity">
                                                {formatNumber(
                                                    product.quantitySold
                                                )}
                                            </td>

                                            <td className="sales-product-transactions">
                                                {formatNumber(
                                                    product.transactions
                                                )}
                                            </td>

                                            <td className="sales-product-revenue">
                                                {formatCurrency(
                                                    product.revenue
                                                )}
                                            </td>

                                            <td
                                                className={`sales-product-cost ${
                                                    !hasCompleteCost
                                                        ? "sales-value-unavailable"
                                                        : ""
                                                }`}
                                            >
                                                {hasCompleteCost
                                                    ? formatCurrency(
                                                          product.costOfGoodsSold
                                                      )
                                                    : "N/A"}
                                            </td>

                                            <td
                                                className={`sales-product-profit ${getProfitClass(
                                                    grossProfit
                                                )}`}
                                            >
                                                {formatCurrency(
                                                    grossProfit
                                                )}
                                            </td>

                                            <td
                                                className={`sales-product-margin ${getProfitClass(
                                                    grossProfitMargin
                                                )}`}
                                            >
                                                {formatPercentage(
                                                    grossProfitMargin
                                                )}
                                            </td>
                                        </tr>
                                    );
                                }
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {hasIncompleteCost && (
                <div className="sales-product-warning">
                    <AlertCircle
                        size={16}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />

                    <span>
                        Some products have incomplete
                        historical acquisition costs.
                        Their cost of goods sold,
                        gross profit, and profit margin
                        are unavailable.
                    </span>
                </div>
            )}

            {beforeOrderDiscounts &&
                records.length > 0 && (
                    <div className="sales-product-note">
                        <Info
                            size={16}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />

                        <span>
                            Product-level revenue and
                            gross profit are calculated
                            before order-level discounts.
                            Overall sales summaries include
                            applied discounts.
                        </span>
                    </div>
                )}
        </section>
    );
}