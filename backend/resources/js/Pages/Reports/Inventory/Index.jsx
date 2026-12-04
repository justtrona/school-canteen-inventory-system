import React from "react";

import { Head } from "@inertiajs/react";

import {
    AlertCircle,
    CalendarDays,
    LoaderCircle,
} from "lucide-react";

import InventoryLayout from "@/Layouts/InventoryLayout";

import ReportTabs from "./Components/ReportTabs";
import SummaryCards from "./Components/SummaryCards";
import InventoryValuation from "./Components/InventoryValuation";
import StockInReport from "./Components/StockInReport";
import StockOutReport from "./Components/StockOutReport";
import StockMovementReport from "./Components/StockMovementReport";
import StockAlerts from "./Components/StockAlerts";
import ReportFilters from "./Components/ReportFilters";
import ReportPagination from "./Components/ReportPagination";

import useReportFilters from "./Hooks/useReportFilters";

import {
    formatDate,
} from "./Utils/formatters";

import "../../../../css/inventory-reports.css";

const REPORT_COMPONENTS = {
    overview: InventoryValuation,
    "stock-in": StockInReport,
    "stock-out": StockOutReport,
    "stock-movements": StockMovementReport,
    "stock-alerts": StockAlerts,
};

const REPORT_DESCRIPTIONS = {
    overview:
        "Monitor current inventory levels, stock valuation, and potential profitability.",

    "stock-in":
        "Review purchase receipts, suppliers, received quantities, and acquisition costs.",

    "stock-out":
        "Track non-sale inventory deductions, affected products, and historical costs.",

    "stock-movements":
        "Review all inventory additions, deductions, and POS sale movements.",

    "stock-alerts":
        "Identify low-stock and out-of-stock products that require attention.",
};

function ReportHeader({
    report,
    reportingDate = {},
    isLoading = false,
}) {
    return (
        <div className="inventory-report-page-header">
            <div className="inventory-report-page-heading">
                <h1>Inventory Reports</h1>

                <p>
                    {REPORT_DESCRIPTIONS[report] ||
                        REPORT_DESCRIPTIONS.overview}
                </p>
            </div>

            <div className="inventory-report-page-header-actions">
                {isLoading && (
                    <div
                        className="inventory-report-loading-indicator"
                        role="status"
                    >
                        <LoaderCircle
                            size={16}
                            strokeWidth={1.8}
                            className="inventory-report-loading-spinner"
                            aria-hidden="true"
                        />

                        <span>Updating report...</span>
                    </div>
                )}

                {reportingDate.today && (
                    <div className="inventory-report-current-date">
                        <CalendarDays
                            size={17}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />

                        <span>
                            {formatDate(
                                reportingDate.today
                            )}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}

function ReportErrors({ errors = {} }) {
    const messages = Object.entries(errors)
        .flatMap(([field, message]) => {
            if (Array.isArray(message)) {
                return message.map((item, index) => ({
                    key: `${field}-${index}`,
                    message: String(item),
                }));
            }

            if (!message) {
                return [];
            }

            return [
                {
                    key: field,
                    message: String(message),
                },
            ];
        });

    if (messages.length === 0) {
        return null;
    }

    return (
        <div
            className="inventory-report-error"
            role="alert"
        >
            <AlertCircle
                size={19}
                strokeWidth={1.8}
                aria-hidden="true"
            />

            <div>
                <strong>
                    Unable to apply report filters
                </strong>

                {messages.map((error) => (
                    <p key={error.key}>
                        {error.message}
                    </p>
                ))}
            </div>
        </div>
    );
}

export default function Index({
    summary = {},
    report = "overview",
    reportSummary = {},
    records = {},
    categories = [],
    suppliers = [],
    filters = {},
    reportOptions = [],
    statusOptions = [],
    movementOptions = [],
    reportingDate = {},
}) {
    const {
        report: activeReport,
        filters: appliedFilters,
        search,
        isLoading,
        errors,

        handleReportChange,
        handleSearchChange,
        handleSearchSubmit,
        handleClearSearch,
        handleFilterChange,
        handleDateRangeChange,
        handleResetFilters,
        handlePageChange,
    } = useReportFilters({
        report,
        filters,
        records,
    });

    const ActiveReportComponent =
        REPORT_COMPONENTS[activeReport] ||
        InventoryValuation;

    return (
        <InventoryLayout>
            <Head title="Inventory Reports" />

            <main
                className="inventory-report-page"
                aria-busy={isLoading}
            >
                <ReportHeader
                    report={activeReport}
                    reportingDate={reportingDate}
                    isLoading={isLoading}
                />

                <ReportTabs
                    activeReport={activeReport}
                    reportOptions={reportOptions}
                    onReportChange={
                        handleReportChange
                    }
                    isLoading={isLoading}
                />

                <ReportErrors errors={errors} />

                <div
                    className={`inventory-report-content ${
                        isLoading
                            ? "inventory-report-content-loading"
                            : ""
                    }`}
                >
                    <SummaryCards
                        report={activeReport}
                        summary={summary}
                        reportSummary={reportSummary}
                    />

                    <div className="inventory-report-details">
                        <ActiveReportComponent
                            key={activeReport}
                            records={records}
                            reportSummary={reportSummary}
                            filters={appliedFilters}
                        >
                            <ReportFilters
                                report={activeReport}
                                filters={appliedFilters}
                                search={search}
                                categories={categories}
                                suppliers={suppliers}
                                statusOptions={statusOptions}
                                movementOptions={
                                    movementOptions
                                }
                                reportingDate={
                                    reportingDate
                                }
                                isLoading={isLoading}
                                onSearchChange={
                                    handleSearchChange
                                }
                                onSearchSubmit={
                                    handleSearchSubmit
                                }
                                onClearSearch={
                                    handleClearSearch
                                }
                                onFilterChange={
                                    handleFilterChange
                                }
                                onDateRangeChange={
                                    handleDateRangeChange
                                }
                                onResetFilters={
                                    handleResetFilters
                                }
                            />
                        </ActiveReportComponent>

                        <ReportPagination
                            records={records}
                            onPageChange={
                                handlePageChange
                            }
                            isLoading={isLoading}
                        />
                    </div>
                </div>
            </main>
        </InventoryLayout>
    );
}