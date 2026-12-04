import React, {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    CalendarDays,
    CalendarRange,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    RotateCcw,
    X,
} from "lucide-react";

const defaultOptions = [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
    { value: "yearly", label: "Yearly" },
    { value: "all", label: "All Time" },
    { value: "custom", label: "Custom" },
];

const periodOrder = [
    "daily",
    "weekly",
    "monthly",
    "yearly",
    "all",
    "custom",
];

export default function SalesPeriodFilter({
    controls,
    periodOptions = [],
}) {
    const dateInputRef = useRef(null);
    const customRangeRef = useRef(null);
    const customTriggerRef = useRef(null);

    const [isCustomOpen, setIsCustomOpen] =
        useState(false);

    const availableOptions = periodOptions.length
        ? periodOptions
        : defaultOptions;

    const options = [...availableOptions]
        .sort(
            (a, b) =>
                periodOrder.indexOf(a.value) -
                periodOrder.indexOf(b.value)
        )
        .map((option) => ({
            ...option,
            label:
                option.value === "custom"
                    ? "Custom"
                    : option.label,
        }));

    const selectedPeriod =
        controls.selectedPeriod || "daily";

    const reportingPeriod =
        controls.reportingPeriod ?? {};

    const isLoading =
        controls.isLoading ?? false;

    const isCustom =
        selectedPeriod === "custom";

    const isAllTime =
        selectedPeriod === "all";

    const isToday =
        selectedPeriod === "daily" &&
        controls.selectedDate === reportingPeriod.today;

    const canNavigate =
        controls.canNavigatePeriods ?? false;

    const currentPeriodLabel = isAllTime
        ? "All recorded sales"
        : reportingPeriod.label ||
          "Select reporting date";

    useEffect(() => {
        if (!isCustomOpen) {
            return;
        }

        const handleOutsideClick = (event) => {
            const container = customRangeRef.current;

            if (
                container &&
                !container.contains(event.target)
            ) {
                setIsCustomOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setIsCustomOpen(false);

                customTriggerRef.current?.focus();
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
    }, [isCustomOpen]);

    useEffect(() => {
        if (!isCustom) {
            setIsCustomOpen(false);
        }
    }, [isCustom]);

    const openDatePicker = () => {
        const input = dateInputRef.current;

        if (!input || isLoading) {
            return;
        }

        try {
            if (typeof input.showPicker === "function") {
                input.showPicker();
                return;
            }
        } catch {
            input.focus();
        }

        input.focus();
        input.click();
    };

    const handlePeriodSelection = (period) => {
        if (isLoading) {
            return;
        }

        if (period === selectedPeriod) {
            if (period === "custom") {
                setIsCustomOpen((previous) => !previous);
            }

            return;
        }

        setIsCustomOpen(period === "custom");

        controls.handlePeriodChange(period);
    };

    const handleCustomSubmit = (event) => {
        event.preventDefault();

        if (
            isLoading ||
            !controls.canApplyCustomRange ||
            controls.invalidDateRange
        ) {
            return;
        }

        controls.applyCustomRange(event);

        setIsCustomOpen(false);
    };

    const handleReset = () => {
        setIsCustomOpen(false);

        controls.handleToday();
    };

    const closeCustomRange = () => {
        setIsCustomOpen(false);

        customTriggerRef.current?.focus();
    };

    return (
        <section
            className="sales-period-filter"
            aria-label="Sales reporting filters"
            aria-busy={isLoading}
        >
            <div
                className="sales-period-tabs"
                role="group"
                aria-label="Reporting period"
            >
                {options.map((option) => {
                    const isSelected =
                        selectedPeriod === option.value;

                    return (
                        <button
                            key={option.value}
                            type="button"
                            className={`sales-period-tab ${
                                isSelected
                                    ? "active"
                                    : ""
                            }`}
                            onClick={() =>
                                handlePeriodSelection(
                                    option.value
                                )
                            }
                            aria-pressed={isSelected}
                            disabled={isLoading}
                        >
                            {option.label}
                        </button>
                    );
                })}
            </div>

            <div className="sales-period-actions">
                {canNavigate && (
                    <div className="sales-period-navigation">
                        <button
                            type="button"
                            className="sales-period-nav-button"
                            onClick={
                                controls.handlePreviousPeriod
                            }
                            disabled={
                                isLoading ||
                                !controls.canGoPrevious
                            }
                            aria-label="Previous reporting period"
                            title="Previous period"
                        >
                            <ChevronLeft
                                size={17}
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />
                        </button>

                        <div className="sales-period-date-trigger">
                            <button
                                type="button"
                                className="sales-period-current"
                                onClick={openDatePicker}
                                disabled={isLoading}
                                aria-label={`Choose reporting date. Current period: ${currentPeriodLabel}`}
                                title="Choose reporting date"
                            >
                                <CalendarDays
                                    size={16}
                                    strokeWidth={1.8}
                                    aria-hidden="true"
                                />

                                <span aria-live="polite">
                                    {currentPeriodLabel}
                                </span>
                            </button>

                            <input
                                ref={dateInputRef}
                                id="sales-selected-date"
                                type="date"
                                className="sales-period-native-date"
                                value={
                                    controls.selectedDate ||
                                    ""
                                }
                                onChange={
                                    controls.handleDateChange
                                }
                                disabled={isLoading}
                                aria-label="Choose reporting date"
                                tabIndex={-1}
                            />
                        </div>

                        <button
                            type="button"
                            className="sales-period-nav-button"
                            onClick={
                                controls.handleNextPeriod
                            }
                            disabled={
                                isLoading ||
                                !controls.canGoNext
                            }
                            aria-label="Next reporting period"
                            title="Next period"
                        >
                            <ChevronRight
                                size={17}
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />
                        </button>
                    </div>
                )}

                {isAllTime && (
                    <div
                        className="sales-period-all-time"
                        aria-live="polite"
                    >
                        All recorded transactions
                    </div>
                )}

                {isCustom && (
                    <div
                        ref={customRangeRef}
                        className="sales-custom-popover-wrapper"
                    >
                        <button
                            ref={customTriggerRef}
                            type="button"
                            className={`sales-custom-trigger ${
                                isCustomOpen
                                    ? "active"
                                    : ""
                            }`}
                            onClick={() =>
                                setIsCustomOpen(
                                    (previous) =>
                                        !previous
                                )
                            }
                            disabled={isLoading}
                            aria-expanded={isCustomOpen}
                            aria-controls="sales-custom-popover"
                            title="Choose custom date range"
                        >
                            <CalendarRange
                                size={16}
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />

                            <span>
                                {currentPeriodLabel}
                            </span>

                            <ChevronDown
                                size={14}
                                strokeWidth={1.8}
                                className={`sales-custom-chevron ${
                                    isCustomOpen
                                        ? "open"
                                        : ""
                                }`}
                                aria-hidden="true"
                            />
                        </button>

                        {isCustomOpen && (
                            <div
                                id="sales-custom-popover"
                                className="sales-custom-popover"
                                role="region"
                                aria-label="Custom date range"
                            >
                                <div className="sales-custom-popover-header">
                                    <div>
                                        <h3>
                                            Select date range
                                        </h3>

                                        <p>
                                            Choose a period for
                                            your sales report.
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        className="sales-custom-close"
                                        onClick={
                                            closeCustomRange
                                        }
                                        aria-label="Close date range picker"
                                        title="Close"
                                    >
                                        <X
                                            size={17}
                                            strokeWidth={1.8}
                                            aria-hidden="true"
                                        />
                                    </button>
                                </div>

                                <form
                                    className="sales-custom-range"
                                    onSubmit={
                                        handleCustomSubmit
                                    }
                                >
                                    <div className="sales-custom-range-fields">
                                        <div className="sales-custom-date-field">
                                            <label htmlFor="sales-date-from">
                                                Start Date
                                            </label>

                                            <div className="sales-date-control">
                                                <input
                                                    id="sales-date-from"
                                                    type="date"
                                                    value={
                                                        controls.dateFrom ||
                                                        ""
                                                    }
                                                    max={
                                                        controls.dateTo ||
                                                        undefined
                                                    }
                                                    onChange={(
                                                        event
                                                    ) =>
                                                        controls.setDateFrom(
                                                            event.target.value
                                                        )
                                                    }
                                                    disabled={
                                                        isLoading
                                                    }
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div className="sales-custom-date-field">
                                            <label htmlFor="sales-date-to">
                                                End Date
                                            </label>

                                            <div className="sales-date-control">
                                                <input
                                                    id="sales-date-to"
                                                    type="date"
                                                    value={
                                                        controls.dateTo ||
                                                        ""
                                                    }
                                                    min={
                                                        controls.dateFrom ||
                                                        undefined
                                                    }
                                                    onChange={(
                                                        event
                                                    ) =>
                                                        controls.setDateTo(
                                                            event.target.value
                                                        )
                                                    }
                                                    disabled={
                                                        isLoading
                                                    }
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {controls.invalidDateRange && (
                                        <p
                                            className="sales-filter-error"
                                            role="alert"
                                        >
                                            The start date cannot
                                            be later than the end
                                            date.
                                        </p>
                                    )}

                                    <div className="sales-custom-popover-footer">
                                        <button
                                            type="button"
                                            className="sales-custom-cancel-button"
                                            onClick={
                                                closeCustomRange
                                            }
                                            disabled={
                                                isLoading
                                            }
                                        >
                                            Close
                                        </button>

                                        <button
                                            type="submit"
                                            className="sales-custom-apply-button"
                                            disabled={
                                                isLoading ||
                                                !controls.canApplyCustomRange ||
                                                controls.invalidDateRange
                                            }
                                        >
                                            {isLoading
                                                ? "Applying..."
                                                : "Apply Range"}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>
                )}

                {!isToday && (
                    <button
                        type="button"
                        className="sales-period-reset-button"
                        onClick={handleReset}
                        disabled={
                            isLoading ||
                            !reportingPeriod.today
                        }
                        aria-label="Reset reporting period to today"
                        title="Reset to Today"
                    >
                        <RotateCcw
                            size={16}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </button>
                )}
            </div>
        </section>
    );
}