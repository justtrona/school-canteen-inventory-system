import React from "react";
import { Head } from "@inertiajs/react";
import { Wallet, Info } from "lucide-react";

import InventoryLayout from "../../../Layouts/InventoryLayout.jsx";

import SummaryCards from "./Components/SummaryCards";
import CapitalAllocation from "./Components/CapitalAllocation";
import CapitalTable from "./Components/CapitalTable";

import useCapitalFilters from "./Hooks/useCapitalFilters";

import "../../../../css/capital.css";

export default function Index({
    summary = {},
    products = {},
    categories = [],
    filters = {},
}) {
    const capitalFilters = useCapitalFilters(filters);

    const missingPurchaseCosts = Number(
        summary.missingPurchaseCosts ?? 0
    );

    const missingInventoryCosts = Number(
        summary.missingInventoryCosts ?? 0
    );

    const missingSaleCosts = Number(
        summary.missingSaleCosts ?? 0
    );

    const missingStockOutCosts = Number(
        summary.missingStockOutCosts ?? 0
    );

    const hasMissingCosts =
        missingPurchaseCosts > 0 ||
        missingInventoryCosts > 0 ||
        missingSaleCosts > 0 ||
        missingStockOutCosts > 0;

    return (
        <InventoryLayout>
            <Head title="Capital Management" />

            <div className="capital-page">
                <div className="capital-page-header">
                    <div className="capital-page-heading">
                        <div className="capital-page-icon">
                            <Wallet
                                size={26}
                                strokeWidth={1.8}
                            />
                        </div>

                        <div>
                            <h1>Capital Management</h1>

                            <p>
                                Monitor merchandise investments,
                                inventory valuation, and product
                                profitability.
                            </p>
                        </div>
                    </div>
                </div>

                {hasMissingCosts && (
                    <div
                        className="capital-data-warning"
                        role="alert"
                    >
                        <Info
                            size={20}
                            strokeWidth={1.8}
                        />

                        <div>
                            <h3>
                                Incomplete Costing Information
                            </h3>

                            <p>
                                Some inventory records have missing
                                acquisition or movement costs.
                                Affected financial totals will be
                                displayed as unavailable instead of
                                zero.
                            </p>

                            <div className="capital-warning-details">
                                {missingPurchaseCosts > 0 && (
                                    <span>
                                        Missing purchase costs:{" "}
                                        {missingPurchaseCosts}
                                    </span>
                                )}

                                {missingInventoryCosts > 0 && (
                                    <span>
                                        Products with unknown
                                        inventory costs:{" "}
                                        {missingInventoryCosts}
                                    </span>
                                )}

                                {missingSaleCosts > 0 && (
                                    <span>
                                        Missing sale costs:{" "}
                                        {missingSaleCosts}
                                    </span>
                                )}

                                {missingStockOutCosts > 0 && (
                                    <span>
                                        Missing stock-out costs:{" "}
                                        {missingStockOutCosts}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                <SummaryCards summary={summary} />

                <CapitalAllocation summary={summary} />

                <CapitalTable
                    products={products}
                    categories={categories}
                    filters={capitalFilters}
                />

                {/* <div className="capital-information-note"> */}
                    {/* <Info
                        size={18}
                        strokeWidth={1.8}
                    /> */}
{/* 
                    <div>
                        <strong>
                            Understanding your capital
                        </strong>

                        <p>
                            Total capital invested represents the
                            cumulative acquisition cost of recorded
                            merchandise purchases. Current inventory
                            value represents the cost of remaining
                            stock using weighted average costing.
                            These figures do not include cash
                            capital, operating expenses, or owner
                            withdrawals.
                        </p>

                        <p>
                            Potential sales and gross profit are
                            theoretical estimates based on current
                            inventory quantities and selling prices.
                            They are not actual realized earnings.
                        </p>
                    </div> */}
                {/* </div> */}
            </div>
        </InventoryLayout>
    );
}