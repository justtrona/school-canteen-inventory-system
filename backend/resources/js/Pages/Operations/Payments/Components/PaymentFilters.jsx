import React from "react";
import {
    ListFilter,
    RotateCcw,
    CreditCard,
    CalendarDays,
    X,
} from "lucide-react";

import { PAYMENT_STATUSES } from "../Utils/constants.js";
import { formatPaymentMethod } from "../Utils/formatters.js";

export default function PaymentFilters({
    status = "all",
    paymentMethod = "all",
    paymentMethods = [],
    dateFrom = "",
    dateTo = "",
    dateError = "",
    onStatusChange,
    onPaymentMethodChange,
    onDateFromChange,
    onDateToChange,
    onApplyDates,
    onClearDates,
    onClear,
    hasActiveFilters = false,
    hasActiveDateFilters = false,
    hasPendingDateChanges = false,
}) {
    const invalidDateRange =
        Boolean(dateFrom && dateTo && dateFrom > dateTo);

    const validationMessage =
        dateError ||
        (invalidDateRange
            ? "The ending date must not be earlier than the starting date."
            : "");

    return (
        <div className="payments-filters">
            <div className="payments-filter-actions">
                <div className="payments-status-filter">
                    <ListFilter
                        size={16}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />

                    <select
                        value={status}
                        onChange={(event) =>
                            onStatusChange(event.target.value)
                        }
                        aria-label="Filter payments by status"
                    >
                        {PAYMENT_STATUSES.map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                            >
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="payments-method-filter">
                    <CreditCard
                        size={16}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />

                    <select
                        value={paymentMethod}
                        onChange={(event) =>
                            onPaymentMethodChange(
                                event.target.value
                            )
                        }
                        aria-label="Filter by payment method"
                    >
                        <option value="all">
                            All Payment Methods
                        </option>

                        {paymentMethods
                            .filter((method) => method !== "all")
                            .map((method) => (
                                <option
                                    key={method}
                                    value={method}
                                >
                                    {formatPaymentMethod(method)}
                                </option>
                            ))}
                    </select>
                </div>

                {hasActiveFilters && (
                    <button
                        type="button"
                        className="payments-clear-button"
                        onClick={onClear}
                        title="Clear all filters"
                    >
                        <RotateCcw
                            size={14}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />

                        Clear Filters
                    </button>
                )}
            </div>

            <form
                className="payments-date-filters"
                onSubmit={onApplyDates}
                noValidate
            >
                <div className="payments-date-field">
                    <label htmlFor="payments-date-from">
                        From Date
                    </label>

                    <div className="payments-date-control">
                        <input
                            id="payments-date-from"
                            type="date"
                            value={dateFrom}
                            max={dateTo || undefined}
                            onChange={(event) =>
                                onDateFromChange(event.target.value)
                            }
                            aria-invalid={Boolean(validationMessage)}
                            aria-describedby={
                                validationMessage
                                    ? "payments-date-error"
                                    : undefined
                            }
                        />
                    </div>
                </div>

                <div className="payments-date-field">
                    <label htmlFor="payments-date-to">
                        To Date
                    </label>

                    <div className="payments-date-control">
                        <input
                            id="payments-date-to"
                            type="date"
                            value={dateTo}
                            min={dateFrom || undefined}
                            onChange={(event) =>
                                onDateToChange(event.target.value)
                            }
                            aria-invalid={Boolean(validationMessage)}
                            aria-describedby={
                                validationMessage
                                    ? "payments-date-error"
                                    : undefined
                            }
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    className="payments-apply-date-filters"
                    disabled={
                        !hasPendingDateChanges ||
                        Boolean(validationMessage)
                    }
                >
                    <CalendarDays
                        size={15}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />

                    Apply
                </button>

                {(hasActiveDateFilters || dateFrom || dateTo) && (
                    <button
                        type="button"
                        className="payments-clear-date-filters"
                        onClick={onClearDates}
                        aria-label="Clear date filters"
                        title="Clear date filters"
                    >
                        <X size={16} strokeWidth={1.8} />
                    </button>
                )}
            </form>

            {validationMessage && (
                <p
                    id="payments-date-error"
                    className="payments-date-error"
                    role="alert"
                >
                    {validationMessage}
                </p>
            )}
        </div>
    );
}