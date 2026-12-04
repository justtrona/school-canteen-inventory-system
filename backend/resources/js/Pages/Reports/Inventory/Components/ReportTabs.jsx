import React from "react";

const defaultOptions = [
    { value: "overview", label: "Overview" },
    { value: "stock-in", label: "Stock In" },
    { value: "stock-out", label: "Stock Out" },
    { value: "stock-movements", label: "Stock Movements" },
    { value: "stock-alerts", label: "Stock Alerts" },
];

export default function ReportTabs({
    activeReport = "overview",
    reportOptions = [],
    onReportChange,
    isLoading = false,
}) {
    const options = reportOptions.length
        ? reportOptions
        : defaultOptions;

    const handleReportChange = (report) => {
        if (isLoading || report === activeReport) {
            return;
        }

        onReportChange?.(report);
    };

    return (
        <div
            className="inventory-report-tabs-container"
            aria-busy={isLoading}
        >
            <nav
                className="inventory-report-tabs"
                aria-label="Inventory report navigation"
            >
                {options.map((option) => {
                    const isActive =
                        activeReport === option.value;

                    return (
                        <button
                            key={option.value}
                            type="button"
                            className={`inventory-report-tab ${
                                isActive ? "active" : ""
                            }`}
                            onClick={() =>
                                handleReportChange(
                                    option.value
                                )
                            }
                            aria-current={
                                isActive
                                    ? "page"
                                    : undefined
                            }
                            disabled={isLoading}
                        >
                            {option.label}
                        </button>
                    );
                })}
            </nav>
        </div>
    );
}