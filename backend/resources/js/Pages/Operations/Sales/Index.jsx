import React from "react";
import { Head } from "@inertiajs/react";

import InventoryLayout from "../../../Layouts/InventoryLayout.jsx";

import SalesPeriodFilter from "./Components/SalesPeriodFilter.jsx";
import SummaryCards from "./Components/SummaryCards.jsx";
import RevenueTrend from "./Components/RevenueTrend.jsx";
import BestSellingProducts from "./Components/BestSellingProducts.jsx";
import ProductPerformance from "./Components/ProductPerformance.jsx";
import SalesTable from "./Components/SalesTable.jsx";

import useSalesFilters from "./Hooks/useSalesFilters.js";

import "../../../../css/sales.css";

export default function Index({
    summary = {},
    sales = {},
    filters = {},
    trend = {},
    productPerformance = [],
    bestSellingProducts = [],
    reportingPeriod = {},
    periodOptions = [],
}) {
    const filterControls = useSalesFilters(
        filters,
        reportingPeriod
    );

    return (
        <InventoryLayout>
            <Head title="Sales Management" />

            <div
                className="sales-page"
                aria-busy={filterControls.isLoading}
            >
                <div className="sales-page-header">
                    <div className="sales-page-heading">
                        <h1>Sales Management</h1>

                        <p>
                            Monitor canteen sales, revenue,
                            and profitability.
                        </p>
                    </div>

                    <SalesPeriodFilter
                        controls={filterControls}
                        periodOptions={periodOptions}
                    />
                </div>

                <div className="sales-content">
                    {summary.hasCompleteCost === false && (
                        <div
                            className="sales-cost-warning"
                            role="alert"
                        >
                            <strong>
                                Incomplete inventory costing
                            </strong>

                            <p>
                                Some sales transactions have
                                missing acquisition costs.
                                Profitability calculations may
                                be unavailable for the selected
                                reporting period.
                            </p>

                            <span>
                                Affected transactions:{" "}
                                {summary.incompleteCostOrders ?? 0}
                                {" | "}
                                Missing cost items:{" "}
                                {summary.missingCostItems ?? 0}
                            </span>
                        </div>
                    )}

                    <SummaryCards
                        summary={summary}
                    />

                    <div className="sales-analytics-grid">
                        <RevenueTrend
                            key={`${reportingPeriod.type}-${trend.startDate}-${trend.endDate}`}
                            trend={trend}
                        />

                        <BestSellingProducts
                            products={bestSellingProducts}
                        />
                    </div>

                    <ProductPerformance
                        products={productPerformance}
                    />

                    <SalesTable
                        sales={sales}
                        filterControls={filterControls}
                    />
                </div>
            </div>
        </InventoryLayout>
    );
}