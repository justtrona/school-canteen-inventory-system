import React, {
    useEffect,
    useRef,
    useState,
} from "react";

import { createPortal } from "react-dom";
import axios from "axios";

import {
    X,
    Wallet,
    Package,
    ShoppingBag,
    TrendingUp,
    History,
    Info,
    AlertCircle,
    CheckCircle2,
    LoaderCircle,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    Banknote,
    Receipt,
    Layers,
    Scale,
} from "lucide-react";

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

    return Number.isFinite(number) ? number : null;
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
        ? "Unavailable"
        : unitCostFormatter.format(amount);
}

function formatQuantity(value, unit = "") {
    const quantity = toNumber(value);

    return quantity === null
        ? "—"
        : `${quantityFormatter.format(quantity)} ${unit}`.trim();
}

function formatPercentage(value) {
    const amount = toNumber(value);

    return amount === null
        ? "Unavailable"
        : `${amount.toFixed(2)}%`;
}

function formatDate(value) {
    if (!value) {
        return "—";
    }

    const dateOnly = String(value).slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) {
        return "—";
    }

    const date = new Date(`${dateOnly}T00:00:00+08:00`);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return new Intl.DateTimeFormat("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "Asia/Manila",
    }).format(date);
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

    return quantity > 0
        ? {
              label: "In Stock",
              variant: "in-stock",
          }
        : {
              label: "Out of Stock",
              variant: "out-of-stock",
          };
}

function ProductImage({ product }) {
    const [hasError, setHasError] = useState(false);

    const imagePath = product?.image_path;

    if (!imagePath || hasError) {
        return (
            <div className="capital-modal-product-placeholder">
                <Package
                    size={32}
                    strokeWidth={1.6}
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
            className="capital-modal-product-image"
            onError={() => setHasError(true)}
        />
    );
}

function DetailCard({
    label,
    value,
    description,
    icon: Icon,
    variant = "green",
}) {
    return (
        <div
            className={`capital-modal-detail-card capital-modal-detail-card--${variant}`}
        >
            <div className="capital-modal-detail-card-header">
                <span>{label}</span>

                {Icon && (
                    <div className="capital-modal-detail-icon">
                        <Icon
                            size={19}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>
                )}
            </div>

            <strong
                className={
                    value === "Unavailable"
                        ? "capital-modal-value--unavailable"
                        : ""
                }
            >
                {value}
            </strong>

            {description && <small>{description}</small>}
        </div>
    );
}

function DetailRow({
    label,
    value,
    highlight = false,
}) {
    return (
        <div className="capital-modal-detail-row">
            <span>{label}</span>

            <strong
                className={[
                    highlight
                        ? "capital-modal-detail-highlight"
                        : "",
                    value === "Unavailable"
                        ? "capital-modal-value--unavailable"
                        : "",
                ]
                    .filter(Boolean)
                    .join(" ")}
            >
                {value}
            </strong>
        </div>
    );
}

function DetailSection({
    title,
    description,
    icon: Icon,
    children,
}) {
    return (
        <section className="capital-modal-section">
            <div className="capital-modal-section-heading">
                {Icon && (
                    <Icon
                        size={20}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />
                )}

                <div>
                    <h3>{title}</h3>

                    {description && <p>{description}</p>}
                </div>
            </div>

            {children}
        </section>
    );
}

function InformationNote({ children }) {
    return (
        <div className="capital-modal-information">
            <Info
                size={18}
                strokeWidth={1.8}
                aria-hidden="true"
            />

            <p>{children}</p>
        </div>
    );
}

function ReconciliationIndicator({
    status,
    label,
    description,
    difference,
}) {
    const isReconciled = status === "reconciled";
    const isIncomplete = status === "incomplete";

    const Icon = isReconciled
        ? CheckCircle2
        : AlertCircle;

    const statusLabel = isReconciled
        ? `${label} Reconciled`
        : isIncomplete
            ? `${label} Incomplete`
            : `${label} Unreconciled`;

    return (
        <div
            className={`capital-reconciliation ${
                isReconciled
                    ? "capital-reconciliation--success"
                    : "capital-reconciliation--warning"
            }`}
            role="status"
        >
            <div className="capital-reconciliation-info">
                <Icon
                    size={21}
                    strokeWidth={1.8}
                    aria-hidden="true"
                />

                <div>
                    <h3>{statusLabel}</h3>
                    <p>{description}</p>
                </div>
            </div>

            <div className="capital-reconciliation-amount">
                <span>Difference</span>
                <strong>{difference}</strong>
            </div>
        </div>
    );
}

function ProductReconciliation({ product }) {
    const unit = product.unit_of_measure ?? "";

    const financialDifference = toNumber(
        product.reconciliation_difference
    );

    const quantityDifference = toNumber(
        product.quantity_difference
    );

    const financialStatus =
        financialDifference === null
            ? "incomplete"
            : financialDifference === 0
                ? "reconciled"
                : "unreconciled";

    const quantityStatus =
        quantityDifference === null
            ? "incomplete"
            : quantityDifference === 0
                ? "reconciled"
                : "unreconciled";

    const financialDescription =
        financialStatus === "reconciled"
            ? "All recorded merchandise acquisition costs are accounted for."
            : financialStatus === "incomplete"
                ? "Required costing information is missing."
                : "Recorded acquisition costs do not match allocated inventory costs.";

    const quantityDescription =
        quantityStatus === "reconciled"
            ? "Recorded purchases and deductions match the current stock quantity."
            : quantityStatus === "incomplete"
                ? "Required inventory quantity information is unavailable."
                : "Expected stock does not match the current recorded stock.";

    return (
        <>
            <DetailSection
                title="Financial Reconciliation"
                description="Verify that all recorded merchandise costs are accounted for."
                icon={Scale}
            >
                <div className="capital-modal-detail-list">
                    <DetailRow
                        label="Total Capital Invested"
                        value={formatCurrency(
                            product.total_purchase_cost
                        )}
                    />

                    <DetailRow
                        label="Remaining Inventory Value"
                        value={formatCurrency(
                            product.inventory_value
                        )}
                    />

                    <DetailRow
                        label="Cost of Sold Inventory"
                        value={formatCurrency(
                            product.sold_inventory_cost
                        )}
                    />

                    <DetailRow
                        label="Non-sale Stock Out Cost"
                        value={formatCurrency(
                            product.stock_out_cost
                        )}
                    />

                    <DetailRow
                        label="Total Allocated Capital"
                        value={formatCurrency(
                            product.total_allocated_capital
                        )}
                        highlight
                    />

                    <DetailRow
                        label="Financial Reconciliation Difference"
                        value={formatCurrency(
                            product.reconciliation_difference
                        )}
                        highlight={financialStatus === "reconciled"}
                    />
                </div>
            </DetailSection>

            <ReconciliationIndicator
                status={financialStatus}
                label="Capital"
                description={financialDescription}
                difference={formatCurrency(
                    product.reconciliation_difference
                )}
            />

            <DetailSection
                title="Quantity Reconciliation"
                description="Verify recorded stock against purchases and inventory deductions."
                icon={Layers}
            >
                <div className="capital-modal-detail-list">
                    <DetailRow
                        label="Total Purchased Quantity"
                        value={formatQuantity(
                            product.purchased_quantity,
                            unit
                        )}
                    />

                    <DetailRow
                        label="Total Sold Quantity"
                        value={formatQuantity(
                            product.sold_quantity,
                            unit
                        )}
                    />

                    <DetailRow
                        label="Non-sale Stock Out Quantity"
                        value={formatQuantity(
                            product.stock_out_quantity,
                            unit
                        )}
                    />

                    <DetailRow
                        label="Expected Remaining Stock"
                        value={formatQuantity(
                            product.expected_quantity,
                            unit
                        )}
                        highlight
                    />

                    <DetailRow
                        label="Current Recorded Stock"
                        value={formatQuantity(
                            product.quantity,
                            unit
                        )}
                    />

                    <DetailRow
                        label="Quantity Reconciliation Difference"
                        value={formatQuantity(
                            product.quantity_difference,
                            unit
                        )}
                        highlight={quantityStatus === "reconciled"}
                    />
                </div>
            </DetailSection>

            <ReconciliationIndicator
                status={quantityStatus}
                label="Quantity"
                description={quantityDescription}
                difference={formatQuantity(
                    product.quantity_difference,
                    unit
                )}
            />

            <InformationNote>
                Reconciliation checks whether recorded
                purchases, inventory costs, sales deductions,
                and non-sale stock removals are consistent.
                It does not represent cash on hand or realized
                profit. Quantity reconciliation compares
                system records and does not replace physical
                inventory counting.
            </InformationNote>
        </>
    );
}

function OverviewTab({ product }) {
    const unit = product.unit_of_measure ?? "";

    return (
        <div className="capital-modal-tab-content">
            <div className="capital-modal-detail-grid">
                <DetailCard
                    label="Total Capital Invested"
                    value={formatCurrency(
                        product.total_purchase_cost
                    )}
                    description="Cumulative merchandise acquisition cost"
                    icon={Wallet}
                />

                <DetailCard
                    label="Current Inventory Value"
                    value={formatCurrency(
                        product.inventory_value
                    )}
                    description="Cost of remaining inventory"
                    icon={Package}
                />

                <DetailCard
                    label="Total Purchased Quantity"
                    value={formatQuantity(
                        product.purchased_quantity,
                        unit
                    )}
                    description={`${Number(
                        product.purchase_count ?? 0
                    )} recorded purchases`}
                    icon={ShoppingBag}
                    variant="blue"
                />

                <DetailCard
                    label="Current Stock"
                    value={formatQuantity(
                        product.quantity,
                        unit
                    )}
                    description="Remaining inventory quantity"
                    icon={Layers}
                    variant="blue"
                />
            </div>

            <DetailSection
                title="Product Cost Information"
                icon={Banknote}
            >
                <div className="capital-modal-detail-list">
                    <DetailRow
                        label="Latest Purchase Cost"
                        value={formatUnitCost(
                            product.latest_purchase_cost
                        )}
                    />

                    <DetailRow
                        label="Weighted Average Cost"
                        value={formatUnitCost(
                            product.average_cost
                        )}
                        highlight
                    />

                    <DetailRow
                        label="Current Selling Price"
                        value={formatCurrency(product.price)}
                    />

                    <DetailRow
                        label="Unit of Measure"
                        value={unit || "—"}
                    />
                </div>
            </DetailSection>

            <DetailSection
                title="Capital Allocation"
                icon={Receipt}
            >
                <div className="capital-modal-detail-list">
                    <DetailRow
                        label="Total Capital Invested"
                        value={formatCurrency(
                            product.total_purchase_cost
                        )}
                    />

                    <DetailRow
                        label="Remaining Inventory Value"
                        value={formatCurrency(
                            product.inventory_value
                        )}
                        highlight
                    />

                    <DetailRow
                        label="Cost of Sold Inventory"
                        value={formatCurrency(
                            product.sold_inventory_cost
                        )}
                    />

                    <DetailRow
                        label="Non-sale Stock Out Cost"
                        value={formatCurrency(
                            product.stock_out_cost
                        )}
                    />

                    <DetailRow
                        label="Total Sold Quantity"
                        value={formatQuantity(
                            product.sold_quantity,
                            unit
                        )}
                    />

                    <DetailRow
                        label="Non-sale Stock Out Quantity"
                        value={formatQuantity(
                            product.stock_out_quantity,
                            unit
                        )}
                    />
                </div>
            </DetailSection>

            <ProductReconciliation product={product} />

            <InformationNote>
                Total capital invested represents all recorded
                acquisition costs for this product. Remaining
                inventory value is calculated using the current
                weighted average unit cost.
            </InformationNote>
        </div>
    );
}

function PurchasesTab({
    product,
    purchases,
    isLoading,
    error,
    onPageChange,
    onRetry,
}) {
    const rows = Array.isArray(purchases?.data)
        ? purchases.data
        : [];

    const currentPage = Number(
        purchases?.current_page ?? 1
    );

    const lastPage = Number(
        purchases?.last_page ?? 1
    );

    const total = Number(purchases?.total ?? 0);
    const from = Number(purchases?.from ?? 0);
    const to = Number(purchases?.to ?? 0);

    const unit = product.unit_of_measure ?? "";

    return (
        <div className="capital-modal-tab-content">
            <div className="capital-modal-detail-grid">
                <DetailCard
                    label="Total Purchase Cost"
                    value={formatCurrency(
                        product.total_purchase_cost
                    )}
                    icon={Wallet}
                    description="All recorded merchandise purchases"
                />

                <DetailCard
                    label="Total Purchase Transactions"
                    value={quantityFormatter.format(
                        Number(product.purchase_count ?? 0)
                    )}
                    icon={History}
                    variant="blue"
                />
            </div>

            <DetailSection
                title="Supplier Purchase History"
                description="Original acquisition costs and stock receipt records."
                icon={History}
            >
                {error && (
                    <div
                        className="capital-modal-inline-error"
                        role="alert"
                    >
                        <AlertCircle
                            size={19}
                            aria-hidden="true"
                        />

                        <span>{error}</span>

                        <button
                            type="button"
                            onClick={onRetry}
                            disabled={isLoading}
                        >
                            Retry
                        </button>
                    </div>
                )}

                <div
                    className="capital-modal-purchase-table-wrapper"
                    aria-busy={isLoading}
                >
                    <table className="capital-modal-purchase-table">
                        <thead>
                            <tr>
                                <th scope="col">
                                    Reference / Date
                                </th>

                                <th scope="col">
                                    Supplier
                                </th>

                                <th
                                    scope="col"
                                    className="capital-table-numeric"
                                >
                                    Quantity
                                </th>

                                <th
                                    scope="col"
                                    className="capital-table-numeric"
                                >
                                    Unit Cost
                                </th>

                                <th
                                    scope="col"
                                    className="capital-table-numeric"
                                >
                                    Total Cost
                                </th>

                                <th
                                    scope="col"
                                    className="capital-table-numeric"
                                >
                                    Average Cost After
                                </th>
                            </tr>
                        </thead>

                        <tbody>
                            {rows.length > 0 ? (
                                rows.map((purchase) => (
                                    <tr key={purchase.movement_id}>
                                        <td>
                                            <div className="capital-modal-purchase-reference">
                                                <strong>
                                                    {purchase.reference_number ||
                                                        "No Reference"}
                                                </strong>

                                                <small>
                                                    {formatDate(
                                                        purchase.received_at
                                                    )}
                                                </small>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="capital-modal-purchase-supplier">
                                                <span>
                                                    {purchase.supplier_name ||
                                                        "Unknown Supplier"}
                                                </span>

                                                <small>
                                                    Received by:{" "}
                                                    {purchase.received_by ||
                                                        "—"}
                                                </small>
                                            </div>
                                        </td>

                                        <td className="capital-table-numeric">
                                            {formatQuantity(
                                                purchase.quantity,
                                                unit
                                            )}
                                        </td>

                                        <td className="capital-table-numeric">
                                            {formatUnitCost(
                                                purchase.unit_cost
                                            )}
                                        </td>

                                        <td className="capital-table-numeric">
                                            <strong className="capital-modal-detail-highlight">
                                                {formatCurrency(
                                                    purchase.total_cost
                                                )}
                                            </strong>
                                        </td>

                                        <td className="capital-table-numeric">
                                            {formatUnitCost(
                                                purchase.average_cost_after
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="capital-modal-purchase-empty"
                                    >
                                        <ShoppingBag
                                            size={30}
                                            strokeWidth={1.6}
                                            aria-hidden="true"
                                        />

                                        <h4>
                                            {isLoading
                                                ? "Loading purchase history..."
                                                : error
                                                    ? "Purchase history unavailable"
                                                    : "No Purchase Records"}
                                        </h4>

                                        {!isLoading && !error && (
                                            <p>
                                                No supplier purchases
                                                have been recorded
                                                for this product.
                                            </p>
                                        )}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    {isLoading && rows.length > 0 && (
                        <div className="capital-modal-purchase-loading">
                            <LoaderCircle
                                size={24}
                                className="capital-spin"
                                aria-hidden="true"
                            />

                            <span>
                                Loading purchase records...
                            </span>
                        </div>
                    )}
                </div>

                <div className="capital-modal-purchase-pagination">
                    <span>
                        {total > 0
                            ? `Showing ${from} to ${to} of ${total} purchases`
                            : "No purchases to display"}
                    </span>

                    {lastPage > 1 && (
                        <div className="capital-modal-purchase-page-controls">
                            <button
                                type="button"
                                className="capital-pagination-button"
                                disabled={
                                    currentPage <= 1 ||
                                    isLoading
                                }
                                onClick={() =>
                                    onPageChange(currentPage - 1)
                                }
                                aria-label="Previous purchase page"
                            >
                                <ChevronLeft
                                    size={18}
                                    aria-hidden="true"
                                />
                            </button>

                            <span>
                                Page {currentPage} of {lastPage}
                            </span>

                            <button
                                type="button"
                                className="capital-pagination-button"
                                disabled={
                                    currentPage >= lastPage ||
                                    isLoading
                                }
                                onClick={() =>
                                    onPageChange(currentPage + 1)
                                }
                                aria-label="Next purchase page"
                            >
                                <ChevronRight
                                    size={18}
                                    aria-hidden="true"
                                />
                            </button>
                        </div>
                    )}
                </div>
            </DetailSection>

            <InformationNote>
                Purchase records retain their original acquisition
                costs. A new supplier purchase updates the current
                weighted average cost without changing historical
                purchase prices.
            </InformationNote>
        </div>
    );
}

function ProfitabilityTab({ product }) {
    const unit = product.unit_of_measure ?? "";

    const potentialProfit = toNumber(
        product.potential_gross_profit
    );

    const potentialMargin = toNumber(
        product.potential_profit_margin
    );

    const profitPerUnit = toNumber(
        product.potential_profit_per_unit
    );

    return (
        <div className="capital-modal-tab-content">
            <div className="capital-modal-detail-grid">
                <DetailCard
                    label="Potential Sales Value"
                    value={formatCurrency(
                        product.potential_sales_value
                    )}
                    description="Estimated revenue from current inventory"
                    icon={Banknote}
                    variant="blue"
                />

                <DetailCard
                    label="Potential Gross Profit"
                    value={formatCurrency(
                        product.potential_gross_profit
                    )}
                    description="Potential sales less inventory cost"
                    icon={TrendingUp}
                    variant={
                        potentialProfit !== null &&
                        potentialProfit < 0
                            ? "red"
                            : "green"
                    }
                />

                <DetailCard
                    label="Potential Profit Per Unit"
                    value={formatUnitCost(profitPerUnit)}
                    description="Selling price less average unit cost"
                    icon={Wallet}
                    variant={
                        profitPerUnit !== null &&
                        profitPerUnit < 0
                            ? "red"
                            : "green"
                    }
                />

                <DetailCard
                    label="Potential Profit Margin"
                    value={formatPercentage(potentialMargin)}
                    description="Estimated gross profit percentage"
                    icon={TrendingUp}
                    variant={
                        potentialMargin !== null &&
                        potentialMargin < 0
                            ? "red"
                            : "green"
                    }
                />
            </div>

            <DetailSection
                title="Potential Profit Breakdown"
                icon={TrendingUp}
            >
                <div className="capital-modal-detail-list">
                    <DetailRow
                        label="Current Stock"
                        value={formatQuantity(
                            product.quantity,
                            unit
                        )}
                    />

                    <DetailRow
                        label="Selling Price Per Unit"
                        value={formatCurrency(product.price)}
                    />

                    <DetailRow
                        label="Average Acquisition Cost Per Unit"
                        value={formatUnitCost(
                            product.average_cost
                        )}
                    />

                    <DetailRow
                        label="Potential Sales Value"
                        value={formatCurrency(
                            product.potential_sales_value
                        )}
                    />

                    <DetailRow
                        label="Current Inventory Value"
                        value={formatCurrency(
                            product.inventory_value
                        )}
                    />

                    <DetailRow
                        label="Potential Gross Profit"
                        value={formatCurrency(
                            product.potential_gross_profit
                        )}
                        highlight={
                            potentialProfit !== null &&
                            potentialProfit >= 0
                        }
                    />
                </div>
            </DetailSection>

            <DetailSection
                title="Historical Inventory Deductions"
                icon={ShoppingBag}
            >
                <div className="capital-modal-detail-list">
                    <DetailRow
                        label="Total Sold Quantity"
                        value={formatQuantity(
                            product.sold_quantity,
                            unit
                        )}
                    />

                    <DetailRow
                        label="Cost of Sold Inventory"
                        value={formatCurrency(
                            product.sold_inventory_cost
                        )}
                    />

                    <DetailRow
                        label="Non-sale Stock Out Quantity"
                        value={formatQuantity(
                            product.stock_out_quantity,
                            unit
                        )}
                    />

                    <DetailRow
                        label="Non-sale Stock Out Cost"
                        value={formatCurrency(
                            product.stock_out_cost
                        )}
                    />
                </div>
            </DetailSection>

            <InformationNote>
                Potential sales and gross profit are theoretical
                estimates assuming the remaining inventory is
                sold at its current selling price. Actual sales
                revenue, realized gross profit, discounts, and
                returns will be reported in Sales Management.
            </InformationNote>
        </div>
    );
}

const tabs = [
    {
        key: "overview",
        label: "Overview",
        icon: Wallet,
    },
    {
        key: "purchases",
        label: "Purchase History",
        icon: History,
    },
    {
        key: "profitability",
        label: "Profitability",
        icon: TrendingUp,
    },
];

export default function ViewCapitalModal({
    isOpen = false,
    product = null,
    productId = null,
    onClose,
}) {
    const id = productId ?? product?.id;

    const [activeTab, setActiveTab] = useState("overview");
    const [details, setDetails] = useState(null);
    const [purchases, setPurchases] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const [isPurchaseLoading, setIsPurchaseLoading] =
        useState(false);

    const [error, setError] = useState("");
    const [purchaseError, setPurchaseError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    const modalRef = useRef(null);
    const closeButtonRef = useRef(null);

    const purchaseRequestRef = useRef(null);
    const purchasePageRef = useRef(1);

    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        closeButtonRef.current?.focus();

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                onCloseRef.current?.();
                return;
            }

            if (event.key !== "Tab") {
                return;
            }

            const modal = modalRef.current;

            if (!modal) {
                return;
            }

            const focusableElements = Array.from(
                modal.querySelectorAll(
                    [
                        "button:not([disabled])",
                        "a[href]",
                        "input:not([disabled])",
                        "select:not([disabled])",
                        "textarea:not([disabled])",
                        '[tabindex]:not([tabindex="-1"])',
                    ].join(",")
                )
            ).filter(
                (element) =>
                    element.tabIndex >= 0 &&
                    element.getClientRects().length > 0
            );

            if (focusableElements.length === 0) {
                event.preventDefault();
                return;
            }

            const firstElement = focusableElements[0];

            const lastElement =
                focusableElements[focusableElements.length - 1];

            const activeElement = document.activeElement;

            if (
                event.shiftKey &&
                (
                    activeElement === firstElement ||
                    !modal.contains(activeElement)
                )
            ) {
                event.preventDefault();
                lastElement.focus();
            } else if (
                !event.shiftKey &&
                (
                    activeElement === lastElement ||
                    !modal.contains(activeElement)
                )
            ) {
                event.preventDefault();
                firstElement.focus();
            }
        };

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.body.style.overflow =
                previousOverflow;

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );

            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus();
            }
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        if (!id) {
            setDetails(null);
            setPurchases(null);
            setIsLoading(false);
            setError("No product was selected.");
            return;
        }

        const controller = new AbortController();

        purchaseRequestRef.current?.abort();
        purchaseRequestRef.current = null;

        setIsLoading(true);
        setIsPurchaseLoading(false);

        setError("");
        setPurchaseError("");

        setDetails(null);
        setPurchases(null);

        setActiveTab("overview");

        purchasePageRef.current = 1;

        axios
            .get(`/capital/${id}`, {
                params: {
                    purchase_page: 1,
                },

                signal: controller.signal,

                headers: {
                    Accept: "application/json",
                },
            })
            .then((response) => {
                if (controller.signal.aborted) {
                    return;
                }

                if (!response.data?.product) {
                    throw new Error(
                        "Invalid product details response."
                    );
                }

                setDetails(response.data.product);
                setPurchases(response.data.purchases ?? null);
            })
            .catch((requestError) => {
                if (
                    controller.signal.aborted ||
                    axios.isCancel(requestError)
                ) {
                    return;
                }

                const status =
                    requestError.response?.status;

                if (status === 401) {
                    setError(
                        "Your session has expired. Please log in again."
                    );
                } else if (status === 403) {
                    setError(
                        "You do not have permission to view capital details."
                    );
                } else if (status === 404) {
                    setError(
                        "This product could not be found."
                    );
                } else {
                    setError(
                        "Unable to load product capital details. Please try again."
                    );
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            });

        return () => {
            controller.abort();

            purchaseRequestRef.current?.abort();
            purchaseRequestRef.current = null;
        };
    }, [isOpen, id, reloadKey]);

    const loadPurchasePage = async (page) => {
        if (
            !id ||
            !isOpen ||
            page < 1
        ) {
            return;
        }

        purchaseRequestRef.current?.abort();

        const controller = new AbortController();

        purchaseRequestRef.current = controller;
        purchasePageRef.current = page;

        setIsPurchaseLoading(true);
        setPurchaseError("");

        try {
            const response = await axios.get(
                `/capital/${id}`,
                {
                    params: {
                        purchase_page: page,
                    },

                    signal: controller.signal,

                    headers: {
                        Accept: "application/json",
                    },
                }
            );

            if (controller.signal.aborted) {
                return;
            }

            if (
                !response.data?.product ||
                !response.data?.purchases
            ) {
                throw new Error(
                    "Invalid purchase history response."
                );
            }

            setDetails(response.data.product);
            setPurchases(response.data.purchases);
        } catch (requestError) {
            if (
                controller.signal.aborted ||
                axios.isCancel(requestError)
            ) {
                return;
            }

            setPurchaseError(
                "Unable to load purchase history. Please try again."
            );
        } finally {
            if (
                !controller.signal.aborted &&
                purchaseRequestRef.current === controller
            ) {
                purchaseRequestRef.current = null;
                setIsPurchaseLoading(false);
            }
        }
    };

    const handleTabKeyDown = (event, currentIndex) => {
        let nextIndex = currentIndex;

        if (event.key === "ArrowRight") {
            nextIndex = (currentIndex + 1) % tabs.length;
        } else if (event.key === "ArrowLeft") {
            nextIndex =
                (currentIndex - 1 + tabs.length) %
                tabs.length;
        } else if (event.key === "Home") {
            nextIndex = 0;
        } else if (event.key === "End") {
            nextIndex = tabs.length - 1;
        } else {
            return;
        }

        event.preventDefault();

        const nextTab = tabs[nextIndex];

        setActiveTab(nextTab.key);

        document
            .getElementById(`capital-tab-${nextTab.key}`)
            ?.focus();
    };

    if (
        !isOpen ||
        typeof document === "undefined"
    ) {
        return null;
    }

    const displayProduct = details ?? product;

    const status = displayProduct
        ? getProductStatus(displayProduct)
        : null;

    const hasMissingCosts =
        Number(details?.missing_purchase_costs ?? 0) > 0 ||
        Number(details?.missing_sale_costs ?? 0) > 0 ||
        Number(details?.missing_stock_out_costs ?? 0) > 0 ||
        Number(details?.missing_inventory_costs ?? 0) > 0 ||
        (
            Number(details?.quantity ?? 0) > 0 &&
            details?.average_cost == null
        );

    return createPortal(
        <div
            className="capital-modal-overlay"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose?.();
                }
            }}
        >
            <div
                ref={modalRef}
                className="capital-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="capital-modal-title"
            >
                <header className="capital-modal-header">
                    <div className="capital-modal-heading">
                        <div className="capital-modal-header-icon">
                            <Wallet
                                size={24}
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />
                        </div>

                        <div>
                            <h2 id="capital-modal-title">
                                Product Capital Details
                            </h2>

                            <p>
                                Merchandise investment and
                                inventory profitability
                            </p>
                        </div>
                    </div>

                    <button
                        ref={closeButtonRef}
                        type="button"
                        className="capital-modal-close"
                        onClick={onClose}
                        aria-label="Close capital details"
                        title="Close"
                    >
                        <X
                            size={22}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </button>
                </header>

                {displayProduct && (
                    <div className="capital-modal-product-banner">
                        <ProductImage
                            key={`${displayProduct.id}-${displayProduct.image_path ?? ""}`}
                            product={displayProduct}
                        />

                        <div className="capital-modal-product-identity">
                            <h3>{displayProduct.name}</h3>

                            <p>
                                {displayProduct.sku || "No SKU"}

                                {" · "}

                                {displayProduct.category_name ||
                                    "Uncategorized"}
                            </p>

                            <span>
                                {formatQuantity(
                                    displayProduct.quantity,
                                    displayProduct.unit_of_measure
                                )}{" "}
                                remaining
                            </span>
                        </div>

                        {status && (
                            <span
                                className={`capital-status capital-status--${status.variant}`}
                            >
                                <span
                                    className="capital-status-dot"
                                    aria-hidden="true"
                                />

                                {status.label}
                            </span>
                        )}
                    </div>
                )}

                {!isLoading && !error && details && (
                    <div
                        className="capital-modal-tabs"
                        role="tablist"
                        aria-label="Product capital information"
                    >
                        {tabs.map((tab, index) => {
                            const Icon = tab.icon;

                            const isActive =
                                activeTab === tab.key;

                            return (
                                <button
                                    key={tab.key}
                                    id={`capital-tab-${tab.key}`}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    aria-controls={`capital-panel-${tab.key}`}
                                    tabIndex={isActive ? 0 : -1}
                                    className={`capital-modal-tab ${
                                        isActive
                                            ? "capital-modal-tab--active"
                                            : ""
                                    }`}
                                    onClick={() =>
                                        setActiveTab(tab.key)
                                    }
                                    onKeyDown={(event) =>
                                        handleTabKeyDown(
                                            event,
                                            index
                                        )
                                    }
                                >
                                    <Icon
                                        size={18}
                                        strokeWidth={1.8}
                                        aria-hidden="true"
                                    />

                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>
                )}

                <div className="capital-modal-body">
                    {isLoading ? (
                        <div
                            className="capital-modal-loading"
                            role="status"
                        >
                            <LoaderCircle
                                size={36}
                                strokeWidth={1.8}
                                className="capital-spin"
                                aria-hidden="true"
                            />

                            <h3>Loading capital details</h3>

                            <p>
                                Retrieving product financial
                                information...
                            </p>
                        </div>
                    ) : error ? (
                        <div
                            className="capital-modal-error"
                            role="alert"
                        >
                            <AlertCircle
                                size={38}
                                strokeWidth={1.7}
                                aria-hidden="true"
                            />

                            <h3>
                                Unable to Load Capital Details
                            </h3>

                            <p>{error}</p>

                            <button
                                type="button"
                                className="capital-modal-retry-button"
                                onClick={() =>
                                    setReloadKey(
                                        (previous) => previous + 1
                                    )
                                }
                            >
                                <RefreshCw
                                    size={17}
                                    aria-hidden="true"
                                />

                                Try Again
                            </button>
                        </div>
                    ) : details ? (
                        <>
                            {hasMissingCosts && (
                                <div
                                    className="capital-modal-cost-warning"
                                    role="alert"
                                >
                                    <AlertCircle
                                        size={19}
                                        strokeWidth={1.8}
                                        aria-hidden="true"
                                    />

                                    <div>
                                        <strong>
                                            Incomplete Costing Information
                                        </strong>

                                        <p>
                                            Some financial records
                                            have missing costs.
                                            Affected values are
                                            displayed as unavailable.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {details.reconciliation_status ===
                                "unreconciled" && (
                                <div
                                    className="capital-modal-cost-warning"
                                    role="alert"
                                >
                                    <AlertCircle
                                        size={19}
                                        strokeWidth={1.8}
                                        aria-hidden="true"
                                    />

                                    <div>
                                        <strong>
                                            Reconciliation Required
                                        </strong>

                                        <p>
                                            A financial or quantity
                                            discrepancy was detected.
                                            Review the reconciliation
                                            details in the Overview tab.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div
                                key={activeTab}
                                id={`capital-panel-${activeTab}`}
                                role="tabpanel"
                                aria-labelledby={`capital-tab-${activeTab}`}
                                tabIndex={0}
                            >
                                {activeTab === "overview" && (
                                    <OverviewTab product={details} />
                                )}

                                {activeTab === "purchases" && (
                                    <PurchasesTab
                                        product={details}
                                        purchases={purchases}
                                        isLoading={isPurchaseLoading}
                                        error={purchaseError}
                                        onPageChange={loadPurchasePage}
                                        onRetry={() =>
                                            loadPurchasePage(
                                                purchasePageRef.current
                                            )
                                        }
                                    />
                                )}

                                {activeTab === "profitability" && (
                                    <ProfitabilityTab
                                        product={details}
                                    />
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="capital-modal-error">
                            <AlertCircle
                                size={34}
                                aria-hidden="true"
                            />

                            <h3>
                                No Product Details Available
                            </h3>
                        </div>
                    )}
                </div>

                <footer className="capital-modal-footer">
                    <div className="capital-modal-footer-note">
                        <Info
                            size={16}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />

                        <span>
                            Financial information is read-only.
                        </span>
                    </div>

                    <button
                        type="button"
                        className="capital-modal-close-button"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </footer>
            </div>
        </div>,
        document.body
    );
}