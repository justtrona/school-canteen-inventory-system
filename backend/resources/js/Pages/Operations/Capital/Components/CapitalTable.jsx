import React, { useState } from "react";

import {
    Eye,
    Package,
    Wallet,
    PackageSearch,
} from "lucide-react";

import CapitalSearch from "./CapitalSearch";
import CapitalFilters from "./CapitalFilters";
import CapitalPagination from "./CapitalPagination";

import ViewCapitalModal from "../Modals/ViewCapitalModal";

const currencyFormatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const unitCostFormatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
});

const quantityFormatter = new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
});

function toNumber(value) {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : null;
}

function formatCurrency(value) {
    const amount = toNumber(value);

    return amount === null
        ? "Unavailable"
        : currencyFormatter.format(amount);
}

function formatUnitCost(value) {
    const amount = toNumber(value);

    return amount === null
        ? "—"
        : unitCostFormatter.format(amount);
}

function formatQuantity(value) {
    const quantity = toNumber(value);

    return quantity === null
        ? "—"
        : quantityFormatter.format(quantity);
}

function getProductStatus(product) {
    if (product.archived_at) {
        return {
            label: "Archived",
            variant: "archived",
        };
    }

    const isActive =
        product.is_active === true ||
        product.is_active === 1 ||
        product.is_active === "1";

    if (!isActive) {
        return {
            label: "Inactive",
            variant: "inactive",
        };
    }

    const quantity = toNumber(product.quantity);

    if (quantity === null) {
        return {
            label: "Unknown",
            variant: "inactive",
        };
    }

    if (quantity <= 0) {
        return {
            label: "Out of Stock",
            variant: "out-of-stock",
        };
    }

    return {
        label: "In Stock",
        variant: "in-stock",
    };
}

function ProductImage({ product }) {
    const [hasError, setHasError] = useState(false);

    const imagePath = product.image_path;

    if (!imagePath || hasError) {
        return (
            <div className="capital-product-image-placeholder">
                <Package
                    size={21}
                    strokeWidth={1.7}
                    aria-hidden="true"
                />
            </div>
        );
    }

    const imageUrl =
        imagePath.startsWith("/") ||
        imagePath.startsWith("http://") ||
        imagePath.startsWith("https://")
            ? imagePath
            : `/storage/${imagePath}`;

    return (
        <img
            src={imageUrl}
            alt={product.name}
            className="capital-product-image"
            loading="lazy"
            onError={() => setHasError(true)}
        />
    );
}

function FinancialValue({
    value,
    className = "",
    unitCost = false,
}) {
    const isUnavailable = toNumber(value) === null;

    return (
        <span
            className={[
                "capital-financial-value",
                isUnavailable
                    ? "capital-financial-value--unavailable"
                    : "",
                className,
            ]
                .filter(Boolean)
                .join(" ")}
        >
            {unitCost
                ? formatUnitCost(value)
                : formatCurrency(value)}
        </span>
    );
}

export default function CapitalTable({
    products = {},
    categories = [],
    filters = {},
}) {
    const [selectedProduct, setSelectedProduct] =
        useState(null);

    const productRows = Array.isArray(products.data)
        ? products.data
        : [];

    const totalProducts = Number(products.total ?? 0);

    const openDetails = (product) => {
        setSelectedProduct(product);
    };

    const closeDetails = () => {
        setSelectedProduct(null);
    };

    return (
        <>
            <section
                className="capital-table-card"
                aria-labelledby="capital-table-title"
            >
                <div className="capital-table-header">
                    <div className="capital-table-heading">
                        <div className="capital-section-icon">
                            <Wallet
                                size={22}
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />
                        </div>

                        <div>
                            <h2 id="capital-table-title">
                                Product Capital Breakdown
                            </h2>

                            <p>
                                Monitor the capital invested and
                                remaining inventory value of
                                individual products.
                            </p>
                        </div>
                    </div>

                    <div className="capital-table-count">
                        {totalProducts}{" "}
                        {totalProducts === 1
                            ? "Product"
                            : "Products"}
                    </div>
                </div>

                <div className="capital-table-toolbar">
                    <CapitalSearch filters={filters} />

                    <CapitalFilters
                        categories={categories}
                        filters={filters}
                    />
                </div>

                <div className="capital-table-container">
                    <table className="capital-table">
                        <thead>
                            <tr>
                                <th scope="col">
                                    Product
                                </th>

                                <th scope="col">
                                    Category
                                </th>

                                <th
                                    scope="col"
                                    className="capital-table-numeric"
                                >
                                    Total Purchased
                                </th>

                                <th
                                    scope="col"
                                    className="capital-table-numeric"
                                >
                                    Capital Invested
                                </th>

                                <th
                                    scope="col"
                                    className="capital-table-numeric"
                                >
                                    Current Stock
                                </th>

                                <th
                                    scope="col"
                                    className="capital-table-numeric"
                                >
                                    Latest Unit Cost
                                </th>

                                <th
                                    scope="col"
                                    className="capital-table-numeric"
                                >
                                    Average Cost
                                </th>

                                <th
                                    scope="col"
                                    className="capital-table-numeric"
                                >
                                    Inventory Value
                                </th>

                                <th scope="col">
                                    Status
                                </th>

                                <th
                                    scope="col"
                                    className="capital-table-actions"
                                >
                                    Actions
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {productRows.length > 0 ? (
                                productRows.map((product) => {
                                    const status =
                                        getProductStatus(
                                            product
                                        );

                                    const unit =
                                        product.unit_of_measure ||
                                        "";

                                    const purchaseCount = Number(
                                        product.purchase_count ?? 0
                                    );

                                    return (
                                        <tr key={product.id}>
                                            <td>
                                                <div className="capital-product-cell">
                                                    <ProductImage
                                                        product={
                                                            product
                                                        }
                                                    />

                                                    <div className="capital-product-info">
                                                        <span className="capital-product-name">
                                                            {
                                                                product.name
                                                            }
                                                        </span>

                                                        <span className="capital-product-sku">
                                                            {product.sku ||
                                                                "No SKU"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <span className="capital-product-category">
                                                    {product.category_name ||
                                                        "Uncategorized"}
                                                </span>
                                            </td>

                                            <td className="capital-table-numeric">
                                                <div className="capital-quantity-cell">
                                                    <strong>
                                                        {formatQuantity(
                                                            product.purchased_quantity
                                                        )}{" "}
                                                        {unit}
                                                    </strong>

                                                    <small>
                                                        {
                                                            purchaseCount
                                                        }{" "}
                                                        {purchaseCount === 1
                                                            ? "purchase"
                                                            : "purchases"}
                                                    </small>
                                                </div>
                                            </td>

                                            <td className="capital-table-numeric">
                                                <FinancialValue
                                                    value={
                                                        product.total_purchase_cost
                                                    }
                                                    className="capital-invested-value"
                                                />
                                            </td>

                                            <td className="capital-table-numeric">
                                                <span
                                                    className={`capital-stock-value ${
                                                        toNumber(
                                                            product.quantity
                                                        ) === 0
                                                            ? "capital-stock-value--empty"
                                                            : ""
                                                    }`}
                                                >
                                                    {formatQuantity(
                                                        product.quantity
                                                    )}{" "}
                                                    {unit}
                                                </span>
                                            </td>

                                            <td className="capital-table-numeric">
                                                <FinancialValue
                                                    value={
                                                        product.latest_purchase_cost
                                                    }
                                                    unitCost
                                                />
                                            </td>

                                            <td className="capital-table-numeric">
                                                <FinancialValue
                                                    value={
                                                        product.average_cost
                                                    }
                                                    unitCost
                                                />
                                            </td>

                                            <td className="capital-table-numeric">
                                                <FinancialValue
                                                    value={
                                                        product.inventory_value
                                                    }
                                                    className="capital-inventory-value"
                                                />
                                            </td>

                                            <td>
                                                <span
                                                    className={`capital-status capital-status--${status.variant}`}
                                                >
                                                    <span
                                                        className="capital-status-dot"
                                                        aria-hidden="true"
                                                    />

                                                    {status.label}
                                                </span>
                                            </td>

                                            <td className="capital-table-actions">
                                                <button
                                                    type="button"
                                                    className="capital-view-button"
                                                    onClick={() =>
                                                        openDetails(
                                                            product
                                                        )
                                                    }
                                                    title={`View capital details for ${product.name}`}
                                                    aria-label={`View capital details for ${product.name}`}
                                                >
                                                    <Eye
                                                        size={17}
                                                        strokeWidth={
                                                            1.8
                                                        }
                                                        aria-hidden="true"
                                                    />

                                                    <span>
                                                        View
                                                    </span>
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td
                                        colSpan={10}
                                        className="capital-table-empty-cell"
                                    >
                                        <div className="capital-table-empty">
                                            <div className="capital-table-empty-icon">
                                                <PackageSearch
                                                    size={36}
                                                    strokeWidth={
                                                        1.5
                                                    }
                                                    aria-hidden="true"
                                                />
                                            </div>

                                            <h3>
                                                No products found
                                            </h3>

                                            <p>
                                                There are no
                                                products matching
                                                your current
                                                search or filters.
                                            </p>

                                            {typeof filters.clearFilters ===
                                                "function" && (
                                                <button
                                                    type="button"
                                                    className="capital-empty-reset-button"
                                                    onClick={
                                                        filters.clearFilters
                                                    }
                                                >
                                                    Clear Filters
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="capital-table-footer">
                    <CapitalPagination
                        products={products}
                    />
                </div>

                <div className="capital-table-note">
                    <span>
                        Capital invested represents cumulative
                        merchandise purchase costs.
                    </span>

                    <span>
                        Inventory value is based on current stock
                        and weighted average cost.
                    </span>
                </div>
            </section>

            {selectedProduct && (
                <ViewCapitalModal
                    key={selectedProduct.id}
                    isOpen={true}
                    product={selectedProduct}
                    productId={selectedProduct.id}
                    onClose={closeDetails}
                />
            )}
        </>
    );
}