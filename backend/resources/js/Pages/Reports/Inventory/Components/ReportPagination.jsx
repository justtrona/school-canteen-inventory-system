import React from "react";

import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

import {
    formatNumber,
} from "../Utils/formatters.js";

function getVisiblePages(currentPage, lastPage) {
    if (lastPage <= 7) {
        return Array.from(
            { length: lastPage },
            (_, index) => index + 1
        );
    }

    if (currentPage <= 4) {
        return [
            1,
            2,
            3,
            4,
            5,
            "ellipsis-end",
            lastPage,
        ];
    }

    if (currentPage >= lastPage - 3) {
        return [
            1,
            "ellipsis-start",
            lastPage - 4,
            lastPage - 3,
            lastPage - 2,
            lastPage - 1,
            lastPage,
        ];
    }

    return [
        1,
        "ellipsis-start",
        currentPage - 1,
        currentPage,
        currentPage + 1,
        "ellipsis-end",
        lastPage,
    ];
}

function PaginationButton({
    children,
    onClick,
    disabled = false,
    active = false,
    label,
    navigation = false,
}) {
    return (
        <button
            type="button"
            className={[
                "inventory-report-pagination-button",
                navigation
                    ? "inventory-report-pagination-navigation"
                    : "",
                active ? "active" : "",
            ]
                .filter(Boolean)
                .join(" ")}
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            aria-current={
                active ? "page" : undefined
            }
            title={label}
        >
            {children}
        </button>
    );
}

export default function ReportPagination({
    records = {},
    onPageChange,
    isLoading = false,
}) {
    const currentPage = Math.max(
        1,
        Number(records.current_page) || 1
    );

    const lastPage = Math.max(
        1,
        Number(records.last_page) || 1
    );

    const total = Math.max(
        0,
        Number(records.total) || 0
    );

    const from = Number(records.from) || 0;

    const to = Number(records.to) || 0;

    if (total === 0) {
        return null;
    }

    const visiblePages = getVisiblePages(
        currentPage,
        lastPage
    );

    const isFirstPage = currentPage <= 1;

    const isLastPage = currentPage >= lastPage;

    const handlePageChange = (page) => {
        const nextPage = Number(page);

        if (
            isLoading ||
            !Number.isInteger(nextPage) ||
            nextPage < 1 ||
            nextPage > lastPage ||
            nextPage === currentPage
        ) {
            return;
        }

        onPageChange?.(nextPage);
    };

    return (
        <div
            className="inventory-report-pagination"
            aria-busy={isLoading}
        >
            <div
                className="inventory-report-pagination-info"
                aria-live="polite"
            >
                <span>
                    Showing{" "}
                    <strong>
                        {formatNumber(from)}
                    </strong>
                    {" "}to{" "}
                    <strong>
                        {formatNumber(to)}
                    </strong>
                    {" "}of{" "}
                    <strong>
                        {formatNumber(total)}
                    </strong>
                    {" "}
                    {total === 1
                        ? "record"
                        : "records"}
                </span>
            </div>

            {lastPage > 1 && (
                <nav
                    className="inventory-report-pagination-controls"
                    aria-label="Inventory report pagination"
                >
                    <PaginationButton
                        navigation
                        label="First page"
                        onClick={() =>
                            handlePageChange(1)
                        }
                        disabled={
                            isLoading || isFirstPage
                        }
                    >
                        <ChevronsLeft
                            size={17}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </PaginationButton>

                    <PaginationButton
                        navigation
                        label="Previous page"
                        onClick={() =>
                            handlePageChange(
                                currentPage - 1
                            )
                        }
                        disabled={
                            isLoading || isFirstPage
                        }
                    >
                        <ChevronLeft
                            size={17}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </PaginationButton>

                    <div className="inventory-report-pagination-pages">
                        {visiblePages.map((page) => {
                            if (
                                typeof page === "string"
                            ) {
                                return (
                                    <span
                                        key={page}
                                        className="inventory-report-pagination-ellipsis"
                                        aria-hidden="true"
                                    >
                                        …
                                    </span>
                                );
                            }

                            const isActive =
                                page === currentPage;

                            return (
                                <PaginationButton
                                    key={page}
                                    active={isActive}
                                    label={`Page ${page}`}
                                    disabled={
                                        isLoading ||
                                        isActive
                                    }
                                    onClick={() =>
                                        handlePageChange(
                                            page
                                        )
                                    }
                                >
                                    {page}
                                </PaginationButton>
                            );
                        })}
                    </div>

                    <span className="inventory-report-pagination-mobile-page">
                        Page {currentPage} of {lastPage}
                    </span>

                    <PaginationButton
                        navigation
                        label="Next page"
                        onClick={() =>
                            handlePageChange(
                                currentPage + 1
                            )
                        }
                        disabled={
                            isLoading || isLastPage
                        }
                    >
                        <ChevronRight
                            size={17}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </PaginationButton>

                    <PaginationButton
                        navigation
                        label="Last page"
                        onClick={() =>
                            handlePageChange(lastPage)
                        }
                        disabled={
                            isLoading || isLastPage
                        }
                    >
                        <ChevronsRight
                            size={17}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </PaginationButton>
                </nav>
            )}
        </div>
    );
}