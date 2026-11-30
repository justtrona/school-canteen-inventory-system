import React, { useRef } from "react";

import {
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    RotateCcw,
} from "lucide-react";

const defaultOptions = [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
    { value: "yearly", label: "Yearly" },
    { value: "custom", label: "Custom Range" },
    { value: "all", label: "All Time" },
];

export default function SalesPeriodFilter({
    controls,
    periodOptions = [],
}) {
    const dateInputRef = useRef(null);

    const options = periodOptions.length
        ? periodOptions
        : defaultOptions;

    const selectedPeriod =
        controls.selectedPeriod || "daily";

    const reportingPeriod =
        controls.reportingPeriod ?? {};

    const isLoading =
        controls.isLoading ?? false;

    const isToday =
        selectedPeriod === "daily" &&
        controls.selectedDate === reportingPeriod.today;

    const isCustom =
        selectedPeriod === "custom";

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

    return (
        <div
            className="sales-period-filter"
            aria-busy={isLoading}
        >
            <div className="sales-period-toolbar">
                <div className="sales-period-select-wrapper">
                    <CalendarDays
                        size={16}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />

                    <select
                        id="sales-reporting-period"
                        className="sales-period-select"
                        value={selectedPeriod}
                        onChange={controls.handlePeriodChange}
                        disabled={isLoading}
                        aria-label="Reporting period"
                    >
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
                        size={15}
                        className="sales-period-chevron"
                        aria-hidden="true"
                    />
                </div>

                {controls.canNavigatePeriods && (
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
                            />
                        </button>

                        <div className="sales-period-date-trigger">
                            <button
                                type="button"
                                className="sales-period-current"
                                onClick={openDatePicker}
                                disabled={isLoading}
                                aria-label={`Select reporting date. Current period: ${
                                    reportingPeriod.label ||
                                    "Today"
                                }`}
                                title="Select reporting date"
                            >
                                <span aria-live="polite">
                                    {reportingPeriod.label ||
                                        "Today's Sales"}
                                </span>

                                <CalendarDays
                                    size={16}
                                    strokeWidth={1.8}
                                    aria-hidden="true"
                                />
                            </button>

                            <input
                                ref={dateInputRef}
                                type="date"
                                className="sales-period-native-date"
                                value={
                                    controls.selectedDate || ""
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
                            />
                        </button>
                    </div>
                )}

                {!isToday && (
                    <button
                        type="button"
                        className="sales-period-today-button"
                        onClick={controls.handleToday}
                        disabled={
                            isLoading ||
                            !reportingPeriod.today
                        }
                        title="Return to today's sales"
                    >
                        <RotateCcw
                            size={14}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />

                        Today
                    </button>
                )}
            </div>

            {isCustom && (
                <form
                    className="sales-custom-range"
                    onSubmit={controls.applyCustomRange}
                    aria-busy={isLoading}
                >
                    <div className="sales-custom-range-fields">
                        <div className="sales-custom-date-field">
                            <label htmlFor="sales-date-from">
                                From
                            </label>

                            <div className="sales-date-control">
                                <CalendarDays
                                    size={15}
                                    strokeWidth={1.8}
                                    aria-hidden="true"
                                />

                                <input
                                    id="sales-date-from"
                                    type="date"
                                    value={
                                        controls.dateFrom || ""
                                    }
                                    max={
                                        controls.dateTo ||
                                        undefined
                                    }
                                    onChange={(event) =>
                                        controls.setDateFrom(
                                            event.target.value
                                        )
                                    }
                                    disabled={isLoading}
                                    required
                                />
                            </div>
                        </div>

                        <span className="sales-custom-date-separator">
                            to
                        </span>

                        <div className="sales-custom-date-field">
                            <label htmlFor="sales-date-to">
                                To
                            </label>

                            <div className="sales-date-control">
                                <CalendarDays
                                    size={15}
                                    strokeWidth={1.8}
                                    aria-hidden="true"
                                />

                                <input
                                    id="sales-date-to"
                                    type="date"
                                    value={
                                        controls.dateTo || ""
                                    }
                                    min={
                                        controls.dateFrom ||
                                        undefined
                                    }
                                    onChange={(event) =>
                                        controls.setDateTo(
                                            event.target.value
                                        )
                                    }
                                    disabled={isLoading}
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="sales-custom-apply-button"
                            disabled={
                                !controls.canApplyCustomRange
                            }
                        >
                            {isLoading
                                ? "Applying..."
                                : "Apply"}
                        </button>
                    </div>

                    {controls.invalidDateRange && (
                        <p
                            className="sales-filter-error"
                            role="alert"
                        >
                            The From date cannot be later
                            than the To date.
                        </p>
                    )}
                </form>
            )}
        </div>
    );
}