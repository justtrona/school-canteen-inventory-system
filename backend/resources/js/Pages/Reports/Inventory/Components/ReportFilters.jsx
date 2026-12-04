import React, {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Search,
    X,
    CalendarDays,
    ChevronDown,
    RotateCcw,
    Filter,
} from "lucide-react";

import {
    formatDateRange,
} from "../Utils/formatters.js";

function FilterSelect({
    label,
    value = "",
    options = [],
    onChange,
    disabled = false,
}) {
    return (
        <div className="inventory-report-filter-select-wrapper">
            <select
                className="inventory-report-filter-select"
                aria-label={label}
                value={value ?? ""}
                onChange={(event) =>
                    onChange?.(event.target.value)
                }
                disabled={disabled}
            >
                <option value="">
                    {label}
                </option>

                {options.map((option) => (
                    <option
                        key={option.value}
                        value={option.value}
                    >
                        {option.label}
                    </option>
                ))}
            </select>

            <ChevronDown
                className="inventory-report-filter-chevron"
                size={15}
                strokeWidth={1.8}
                aria-hidden="true"
            />
        </div>
    );
}

function DateRangeFilter({
    dateFrom = "",
    dateTo = "",
    today = "",
    onApply,
    isLoading = false,
}) {
    const [isOpen, setIsOpen] = useState(false);

    const [draftFrom, setDraftFrom] =
        useState(dateFrom);

    const [draftTo, setDraftTo] =
        useState(dateTo);

    const containerRef = useRef(null);

    const triggerRef = useRef(null);

    const hasDateRange = Boolean(
        dateFrom || dateTo
    );

    const isInvalidRange = Boolean(
        draftFrom &&
        draftTo &&
        draftFrom > draftTo
    );

    const hasChanges =
        draftFrom !== dateFrom ||
        draftTo !== dateTo;

    useEffect(() => {
        setDraftFrom(dateFrom);
        setDraftTo(dateTo);
    }, [dateFrom, dateTo]);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const handleOutsideClick = (event) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(
                    event.target
                )
            ) {
                setIsOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setIsOpen(false);
                triggerRef.current?.focus();
            }
        };

        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleEscape
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleEscape
            );
        };
    }, [isOpen]);

    const handleToggle = () => {
        if (isLoading) {
            return;
        }

        if (isOpen) {
            setIsOpen(false);
            return;
        }

        setDraftFrom(dateFrom);
        setDraftTo(dateTo);
        setIsOpen(true);
    };

    const handleApply = (event) => {
        event.preventDefault();

        if (
            isLoading ||
            isInvalidRange ||
            !hasChanges
        ) {
            return;
        }

        onApply?.(draftFrom, draftTo);

        setIsOpen(false);
        triggerRef.current?.focus();
    };

    const handleClear = () => {
        if (isLoading) {
            return;
        }

        setDraftFrom("");
        setDraftTo("");

        if (hasDateRange) {
            onApply?.("", "");
        }

        setIsOpen(false);
        triggerRef.current?.focus();
    };

    const handleToday = () => {
        if (!today || isLoading) {
            return;
        }

        setDraftFrom(today);
        setDraftTo(today);
    };

    return (
        <div
            className="inventory-report-date-filter"
            ref={containerRef}
        >
            <button
                ref={triggerRef}
                type="button"
                className={`inventory-report-date-trigger ${
                    hasDateRange ? "active" : ""
                }`}
                onClick={handleToggle}
                disabled={isLoading}
                aria-expanded={isOpen}
                aria-label="Select report date range"
            >
                <CalendarDays
                    size={16}
                    strokeWidth={1.8}
                    aria-hidden="true"
                />

                <span>
                    {hasDateRange
                        ? formatDateRange(
                              dateFrom,
                              dateTo
                          )
                        : "All Time"}
                </span>

                <ChevronDown
                    size={15}
                    strokeWidth={1.8}
                    aria-hidden="true"
                />
            </button>

            {isOpen && (
                <div className="inventory-report-date-dropdown">
                    <div className="inventory-report-date-dropdown-header">
                        <h3>Select Date Range</h3>

                        <button
                            type="button"
                            className="inventory-report-date-close"
                            onClick={() => {
                                setIsOpen(false);
                                triggerRef.current?.focus();
                            }}
                            aria-label="Close date filter"
                        >
                            <X
                                size={17}
                                strokeWidth={1.8}
                            />
                        </button>
                    </div>

                    <form onSubmit={handleApply}>
                        <div className="inventory-report-date-fields">
                            <label className="inventory-report-date-field">
                                <span>From</span>

                                <input
                                    type="date"
                                    value={draftFrom}
                                    max={
                                        draftTo ||
                                        undefined
                                    }
                                    onChange={(event) =>
                                        setDraftFrom(
                                            event.target.value
                                        )
                                    }
                                    disabled={isLoading}
                                />
                            </label>

                            <label className="inventory-report-date-field">
                                <span>To</span>

                                <input
                                    type="date"
                                    value={draftTo}
                                    min={
                                        draftFrom ||
                                        undefined
                                    }
                                    onChange={(event) =>
                                        setDraftTo(
                                            event.target.value
                                        )
                                    }
                                    disabled={isLoading}
                                />
                            </label>
                        </div>

                        {isInvalidRange && (
                            <p
                                className="inventory-report-filter-error"
                                role="alert"
                            >
                                The end date must be on
                                or after the start date.
                            </p>
                        )}

                        <div className="inventory-report-date-shortcuts">
                            <button
                                type="button"
                                className="inventory-report-date-shortcut"
                                onClick={handleToday}
                                disabled={
                                    !today || isLoading
                                }
                            >
                                Today
                            </button>

                            <button
                                type="button"
                                className="inventory-report-date-shortcut"
                                onClick={handleClear}
                                disabled={isLoading}
                            >
                                All Time
                            </button>
                        </div>

                        <div className="inventory-report-date-dropdown-actions">
                            <button
                                type="button"
                                className="inventory-report-filter-cancel"
                                onClick={() => {
                                    setIsOpen(false);
                                    triggerRef.current?.focus();
                                }}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="inventory-report-filter-apply"
                                disabled={
                                    isLoading ||
                                    isInvalidRange ||
                                    !hasChanges
                                }
                            >
                                Apply
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

export default function ReportFilters({
    report = "overview",
    filters = {},
    search = "",
    categories = [],
    suppliers = [],
    statusOptions = [],
    movementOptions = [],
    reportingDate = {},
    isLoading = false,
    onSearchChange,
    onSearchSubmit,
    onClearSearch,
    onFilterChange,
    onDateRangeChange,
    onResetFilters,
}) {
    const isOverview =
        report === "overview";

    const isStockIn =
        report === "stock-in";

    const isStockOut =
        report === "stock-out";

    const isStockMovement =
        report === "stock-movements";

    const isStockAlerts =
        report === "stock-alerts";

    const showSupplier = isStockIn;

    const showStatus =
        isOverview || isStockAlerts;

    const showMovementType =
        isStockMovement;

    const showDateRange =
        isStockIn ||
        isStockOut ||
        isStockMovement;

    const categoryOptions = categories.map(
        (category) => ({
            value: category.id,
            label: category.name,
        })
    );

    const supplierOptions = suppliers.map(
        (supplier) => ({
            value: supplier.id,
            label: supplier.name,
        })
    );

    const availableStatusOptions = isStockAlerts
        ? statusOptions.filter((option) =>
              [
                  "low-stock",
                  "out-of-stock",
              ].includes(option.value)
          )
        : statusOptions;

    const hasActiveFilters = Boolean(
        search.trim() ||
        filters.search ||
        filters.category_id ||
        (showSupplier && filters.supplier_id) ||
        (showStatus && filters.status) ||
        (showMovementType &&
            filters.movement_type) ||
        (showDateRange &&
            (filters.date_from ||
                filters.date_to))
    );

    const searchPlaceholder = (() => {
        switch (report) {
            case "stock-in":
                return "Search receipts, products, suppliers...";

            case "stock-out":
                return "Search products or reasons...";

            case "stock-movements":
                return "Search movements...";

            case "stock-alerts":
                return "Search stock alerts...";

            default:
                return "Search products or SKU...";
        }
    })();

    const handleSearchSubmit = (event) => {
        event.preventDefault();

        if (isLoading) {
            return;
        }

        onSearchSubmit?.(search);
    };

    return (
        <div
            className="inventory-report-filter-toolbar"
            aria-label="Inventory report filters"
            aria-busy={isLoading}
        >
            <form
                className="inventory-report-search-form"
                onSubmit={handleSearchSubmit}
            >
                <div className="inventory-report-search-wrapper">
                    <Search
                        size={17}
                        strokeWidth={1.8}
                        className="inventory-report-search-icon"
                        aria-hidden="true"
                    />

                    <input
                        type="search"
                        className="inventory-report-search-input"
                        placeholder={searchPlaceholder}
                        aria-label="Search inventory report"
                        value={search}
                        onChange={(event) =>
                            onSearchChange?.(
                                event.target.value
                            )
                        }
                        autoComplete="off"
                        maxLength={100}
                        disabled={isLoading}
                    />

                    {Boolean(
                        search || filters.search
                    ) && (
                        <button
                            type="button"
                            className="inventory-report-search-clear"
                            onClick={() =>
                                onClearSearch?.()
                            }
                            disabled={isLoading}
                            aria-label="Clear search"
                        >
                            <X
                                size={15}
                                strokeWidth={1.8}
                            />
                        </button>
                    )}
                </div>

                <button
                    type="submit"
                    className="inventory-report-search-submit"
                    disabled={isLoading}
                >
                    Search
                </button>
            </form>

            <div className="inventory-report-filter-controls">
                <div
                    className="inventory-report-filter-indicator"
                    aria-hidden="true"
                >
                    <Filter
                        size={16}
                        strokeWidth={1.8}
                    />
                </div>

                <FilterSelect
                    label="All Categories"
                    value={filters.category_id}
                    options={categoryOptions}
                    onChange={(value) =>
                        onFilterChange?.(
                            "category_id",
                            value
                        )
                    }
                    disabled={isLoading}
                />

                {showSupplier && (
                    <FilterSelect
                        label="All Suppliers"
                        value={filters.supplier_id}
                        options={supplierOptions}
                        onChange={(value) =>
                            onFilterChange?.(
                                "supplier_id",
                                value
                            )
                        }
                        disabled={isLoading}
                    />
                )}

                {showStatus && (
                    <FilterSelect
                        label={
                            isStockAlerts
                                ? "All Alerts"
                                : "All Statuses"
                        }
                        value={filters.status}
                        options={
                            availableStatusOptions
                        }
                        onChange={(value) =>
                            onFilterChange?.(
                                "status",
                                value
                            )
                        }
                        disabled={isLoading}
                    />
                )}

                {showMovementType && (
                    <FilterSelect
                        label="All Movements"
                        value={filters.movement_type}
                        options={movementOptions}
                        onChange={(value) =>
                            onFilterChange?.(
                                "movement_type",
                                value
                            )
                        }
                        disabled={isLoading}
                    />
                )}

                {showDateRange && (
                    <DateRangeFilter
                        key={report}
                        dateFrom={
                            filters.date_from || ""
                        }
                        dateTo={
                            filters.date_to || ""
                        }
                        today={
                            reportingDate.today || ""
                        }
                        onApply={
                            onDateRangeChange
                        }
                        isLoading={isLoading}
                    />
                )}

                {hasActiveFilters && (
                    <button
                        type="button"
                        className="inventory-report-filter-reset"
                        onClick={() =>
                            onResetFilters?.()
                        }
                        disabled={isLoading}
                        title="Reset all report filters"
                        aria-label="Reset all report filters"
                    >
                        <RotateCcw
                            size={16}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />

                        <span>Reset</span>
                    </button>
                )}
            </div>
        </div>
    );
}