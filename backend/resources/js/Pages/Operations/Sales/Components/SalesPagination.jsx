import React from "react";
import { Link } from "@inertiajs/react";

import {
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

import {
    formatNumber,
} from "../Utils/formatters.js";

export default function SalesPagination({
    sales = {},
}) {
    const total = Number(sales.total) || 0;
    const currentPage = Number(sales.current_page) || 1;
    const lastPage = Number(sales.last_page) || 1;

    const from = Number(sales.from) || 0;
    const to = Number(sales.to) || 0;

    const previousUrl = sales.prev_page_url ?? null;
    const nextUrl = sales.next_page_url ?? null;

    if (total === 0) {
        return null;
    }

    return (
        <div className="sales-pagination">
            <div className="sales-pagination-info">
                Showing{" "}
                <strong>{formatNumber(from)}</strong>
                {" - "}
                <strong>{formatNumber(to)}</strong>
                {" of "}
                <strong>{formatNumber(total)}</strong>
                {total === 1 ? " sale" : " sales"}
            </div>

            <nav
                className="sales-pagination-controls"
                aria-label="Sales records pagination"
            >
                {previousUrl ? (
                    <Link
                        href={previousUrl}
                        preserveState
                        preserveScroll
                        className="sales-page-button"
                        aria-label="Previous page"
                        rel="prev"
                    >
                        <ChevronLeft
                            size={15}
                            aria-hidden="true"
                        />

                        Previous
                    </Link>
                ) : (
                    <button
                        type="button"
                        className="sales-page-button"
                        aria-label="Previous page"
                        disabled
                    >
                        <ChevronLeft
                            size={15}
                            aria-hidden="true"
                        />

                        Previous
                    </button>
                )}

                <span
                    className="sales-page-indicator"
                    aria-live="polite"
                >
                    Page {formatNumber(currentPage)} of{" "}
                    {formatNumber(lastPage)}
                </span>

                {nextUrl ? (
                    <Link
                        href={nextUrl}
                        preserveState
                        preserveScroll
                        className="sales-page-button"
                        aria-label="Next page"
                        rel="next"
                    >
                        Next

                        <ChevronRight
                            size={15}
                            aria-hidden="true"
                        />
                    </Link>
                ) : (
                    <button
                        type="button"
                        className="sales-page-button"
                        aria-label="Next page"
                        disabled
                    >
                        Next

                        <ChevronRight
                            size={15}
                            aria-hidden="true"
                        />
                    </button>
                )}
            </nav>
        </div>
    );
}