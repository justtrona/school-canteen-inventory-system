import React from "react";

import {
    Trophy,
    Package,
    TrendingUp,
    ShoppingBag,
} from "lucide-react";

import {
    formatCurrency,
    formatNumber,
    toNumber,
} from "../Utils/formatters.js";

function getRankClass(rank) {
    switch (rank) {
        case 1:
            return "sales-ranking-first";

        case 2:
            return "sales-ranking-second";

        case 3:
            return "sales-ranking-third";

        default:
            return "sales-ranking-default";
    }
}

export default function BestSellingProducts({
    products = [],
}) {
    const records = Array.isArray(products)
        ? products
              .filter(
                  (product) =>
                      (toNumber(product.quantitySold) ?? 0) > 0
              )
              .sort((a, b) => {
                  const quantityDifference =
                      (toNumber(b.quantitySold) ?? 0) -
                      (toNumber(a.quantitySold) ?? 0);

                  if (quantityDifference !== 0) {
                      return quantityDifference;
                  }

                  const revenueDifference =
                      (toNumber(b.revenue) ?? 0) -
                      (toNumber(a.revenue) ?? 0);

                  if (revenueDifference !== 0) {
                      return revenueDifference;
                  }

                  return String(
                      a.productName ?? ""
                  ).localeCompare(
                      String(b.productName ?? "")
                  );
              })
              .slice(0, 5)
        : [];

    const highestQuantity = Math.max(
        0,
        ...records.map(
            (product) =>
                toNumber(product.quantitySold) ?? 0
        )
    );

    const totalQuantity = records.reduce(
        (total, product) =>
            total +
            (toNumber(product.quantitySold) ?? 0),
        0
    );

    const hasCompleteRevenue = records.every(
        (product) =>
            toNumber(product.revenue) !== null
    );

    const totalRevenue = hasCompleteRevenue
        ? records.reduce(
              (total, product) =>
                  total +
                  (toNumber(product.revenue) ?? 0),
              0
          )
        : null;

    return (
        <section className="sales-best-selling-section">
            <div className="sales-best-selling-header">
                <div className="sales-section-heading">
                    <div className="sales-section-icon">
                        <Trophy
                            size={20}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>

                    <div>
                        <h2>Best-Selling Products</h2>

                        <p>
                            Top five products ranked
                            by quantity sold.
                        </p>
                    </div>
                </div>

                <span className="sales-best-selling-badge">
                    Top 5
                </span>
            </div>

            {records.length === 0 ? (
                <div className="sales-best-selling-empty">
                    <div className="sales-empty-icon">
                        <ShoppingBag
                            size={28}
                            strokeWidth={1.5}
                            aria-hidden="true"
                        />
                    </div>

                    <h3>No best-selling products</h3>

                    <p>
                        Product rankings will appear
                        when sales are recorded within
                        the selected reporting period.
                    </p>
                </div>
            ) : (
                <>
                    <div className="sales-best-selling-list">
                        {records.map((product, index) => {
                            const rank = index + 1;

                            const quantity =
                                toNumber(
                                    product.quantitySold
                                ) ?? 0;

                            const percentage =
                                highestQuantity > 0
                                    ? Math.min(
                                          100,
                                          (quantity /
                                              highestQuantity) *
                                              100
                                      )
                                    : 0;

                            return (
                                <div
                                    key={product.productId}
                                    className="sales-ranking-item"
                                >
                                    <div className="sales-ranking-top">
                                        <div
                                            className={`sales-ranking-number ${getRankClass(
                                                rank
                                            )}`}
                                            aria-label={`Rank ${rank}`}
                                        >
                                            {rank === 1 ? (
                                                <Trophy
                                                    size={17}
                                                    strokeWidth={1.8}
                                                    aria-hidden="true"
                                                />
                                            ) : (
                                                rank
                                            )}
                                        </div>

                                        <div className="sales-ranking-product-icon">
                                            <Package
                                                size={19}
                                                strokeWidth={1.7}
                                                aria-hidden="true"
                                            />
                                        </div>

                                        <div className="sales-ranking-product-info">
                                            <span className="sales-ranking-product-name">
                                                {product.productName ||
                                                    "Unknown Product"}
                                            </span>

                                            <span className="sales-ranking-product-sku">
                                                {product.productSku ||
                                                    "—"}
                                            </span>
                                        </div>

                                        <div className="sales-ranking-product-values">
                                            <strong className="sales-ranking-revenue">
                                                {formatCurrency(
                                                    product.revenue
                                                )}
                                            </strong>

                                            <span className="sales-ranking-quantity">
                                                {formatNumber(
                                                    quantity
                                                )}{" "}
                                                sold
                                            </span>
                                        </div>
                                    </div>

                                    <div
                                        className="sales-ranking-progress"
                                        role="progressbar"
                                        aria-label={`${product.productName} quantity relative to the best-selling product`}
                                        aria-valuemin={0}
                                        aria-valuemax={
                                            highestQuantity
                                        }
                                        aria-valuenow={
                                            quantity
                                        }
                                        aria-valuetext={`${formatNumber(
                                            quantity
                                        )} items sold`}
                                    >
                                        <div
                                            className={`sales-ranking-progress-fill ${
                                                rank === 1
                                                    ? "sales-ranking-progress-first"
                                                    : ""
                                            }`}
                                            style={{
                                                width: `${percentage}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="sales-best-selling-summary">
                        <div className="sales-best-selling-summary-item">
                            <div className="sales-best-selling-summary-icon">
                                <ShoppingBag
                                    size={17}
                                    strokeWidth={1.8}
                                    aria-hidden="true"
                                />
                            </div>

                            <div>
                                <span>
                                    Top Products Items Sold
                                </span>

                                <strong>
                                    {formatNumber(
                                        totalQuantity
                                    )}
                                </strong>
                            </div>
                        </div>

                        <div className="sales-best-selling-summary-item">
                            <div className="sales-best-selling-summary-icon">
                                <TrendingUp
                                    size={17}
                                    strokeWidth={1.8}
                                    aria-hidden="true"
                                />
                            </div>

                            <div>
                                <span>
                                    Top Products Gross Revenue
                                </span>

                                <strong>
                                    {formatCurrency(
                                        totalRevenue
                                    )}
                                </strong>
                            </div>
                        </div>
                    </div>

                    <div className="sales-best-selling-footer">
                        Rankings are based on quantity
                        sold. Product revenue is shown
                        before order-level discounts.
                    </div>
                </>
            )}
        </section>
    );
}