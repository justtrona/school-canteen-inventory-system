import React from "react";

export default function SummaryCard({
    title,
    value,
    description,
    icon: Icon,
    variant = "green",
}) {
    const isUnavailable =
        value === null ||
        value === undefined ||
        value === "";

    return (
        <div
            className={`capital-summary-card capital-summary-card--${variant}`}
        >
            <div className="capital-summary-card-header">
                <div className="capital-summary-card-title">
                    {title}
                </div>

                {Icon && (
                    <div className="capital-summary-card-icon">
                        <Icon
                            size={22}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </div>
                )}
            </div>

            <div
                className={`capital-summary-card-value ${
                    isUnavailable
                        ? "capital-summary-card-value--unavailable"
                        : ""
                }`}
            >
                {isUnavailable ? "Unavailable" : value}
            </div>

            {description && (
                <p className="capital-summary-card-description">
                    {description}
                </p>
            )}

            {isUnavailable && (
                <span className="capital-summary-card-warning">
                    Incomplete costing information
                </span>
            )}
        </div>
    );
}