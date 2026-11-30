import React from "react";

export default function SummaryCard({
    label,
    value,
    icon: Icon,
    color = "green",
    description = "",
    valueStatus = "default",
    unavailable = false,
}) {
    const displayValue =
        unavailable ||
        value === null ||
        value === undefined
            ? "N/A"
            : value;

    return (
        <div className="sales-summary-card">
            <div className="sales-summary-card-top">
                <span>{label}</span>

                {Icon && (
                    <div
                        className={`sales-summary-icon sales-summary-${color}`}
                    >
                        <Icon
                            size={20}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>
                )}
            </div>

            <h2
                className={`sales-summary-value ${
                    unavailable
                        ? "sales-value-unavailable"
                        : `sales-value-${valueStatus}`
                }`}
            >
                {displayValue}
            </h2>

            {description && (
                <p className="sales-summary-description">
                    {description}
                </p>
            )}
        </div>
    );
}