import React from "react";
import { Link } from "@inertiajs/react";

import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from "lucide-react";

function PaginationButton({
    href,
    children,
    label,
    active = false,
    disabled = false,
}) {
    const className = [
        "capital-pagination-button",
        active ? "capital-pagination-button--active" : "",
        disabled || !href
            ? "capital-pagination-button--disabled"
            : "",
    ]
        .filter(Boolean)
        .join(" ");

    if (disabled || !href) {
        return (
            <button
                type="button"
                className={className}
                disabled
                aria-label={label}
            >
                {children}
            </button>
        );
    }

    if (active) {
        return (
            <span
                className={className}
                aria-current="page"
                aria-label={label}
            >
                {children}
            </span>
        );
    }

    return (
        <Link
            href={href}
            className={className}
            preserveScroll
            preserveState
            aria-label={label}
        >
            {children}
        </Link>
    );
}

export default function CapitalPagination({
    products = {},
}) {
    const currentPage = Number(
        products.current_page ?? 1
    );

    const lastPage = Number(
        products.last_page ?? 1
    );

    const total = Number(
        products.total ?? 0
    );

    const from = Number(
        products.from ?? 0
    );

    const to = Number(
        products.to ?? 0
    );

    const links = Array.isArray(products.links)
        ? products.links
        : [];

    const pageLinks = links.slice(1, -1);

    const isFirstPage = currentPage <= 1;
    const isLastPage = currentPage >= lastPage;

    return (
        <div className="capital-pagination">
            <div className="capital-pagination-info">
                {total > 0 ? (
                    <span>
                        Showing{" "}
                        <strong>
                            {from.toLocaleString("en-PH")}
                        </strong>
                        {" "}to{" "}
                        <strong>
                            {to.toLocaleString("en-PH")}
                        </strong>
                        {" "}of{" "}
                        <strong>
                            {total.toLocaleString("en-PH")}
                        </strong>
                        {" "}
                        {total === 1
                            ? "product"
                            : "products"}
                    </span>
                ) : (
                    <span>No products to display</span>
                )}
            </div>

            {lastPage > 1 && (
                <nav
                    className="capital-pagination-controls"
                    aria-label="Capital product pagination"
                >
                    <PaginationButton
                        href={products.first_page_url}
                        label="Go to first page"
                        disabled={isFirstPage}
                    >
                        <ChevronsLeft
                            size={18}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </PaginationButton>

                    <PaginationButton
                        href={products.prev_page_url}
                        label="Go to previous page"
                        disabled={isFirstPage}
                    >
                        <ChevronLeft
                            size={18}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </PaginationButton>

                    <div className="capital-pagination-pages">
                        {pageLinks.map((link, index) => {
                            if (link.label === "...") {
                                return (
                                    <span
                                        key={`ellipsis-${index}`}
                                        className="capital-pagination-ellipsis"
                                        aria-hidden="true"
                                    >
                                        ...
                                    </span>
                                );
                            }

                            return (
                                <PaginationButton
                                    key={`page-${link.label}-${index}`}
                                    href={link.url}
                                    label={`Go to page ${link.label}`}
                                    active={Boolean(link.active)}
                                    disabled={!link.url}
                                >
                                    {link.label}
                                </PaginationButton>
                            );
                        })}
                    </div>

                    <PaginationButton
                        href={products.next_page_url}
                        label="Go to next page"
                        disabled={isLastPage}
                    >
                        <ChevronRight
                            size={18}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </PaginationButton>

                    <PaginationButton
                        href={products.last_page_url}
                        label="Go to last page"
                        disabled={isLastPage}
                    >
                        <ChevronsRight
                            size={18}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </PaginationButton>
                </nav>
            )}
        </div>
    );
}