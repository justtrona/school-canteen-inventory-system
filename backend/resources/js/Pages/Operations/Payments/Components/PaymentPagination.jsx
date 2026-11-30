import React from "react";
import { Link } from "@inertiajs/react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { formatNumber } from "../Utils/formatters.js";

export default function PaymentPagination({
    payments = {},
}) {
    const links = payments.links ?? [];
    const total = payments.total ?? 0;
    const from = payments.from ?? 0;
    const to = payments.to ?? 0;
    const currentPage = payments.current_page ?? 1;
    const lastPage = payments.last_page ?? 1;

    if (total === 0) {
        return null;
    }

    return (
        <div className="payments-pagination">
            <div className="payments-pagination-info">
                Showing{" "}
                <strong>{formatNumber(from)}</strong>
                {" "}to{" "}
                <strong>{formatNumber(to)}</strong>
                {" "}of{" "}
                <strong>{formatNumber(total)}</strong>
                {" "}payments
            </div>

            {lastPage > 1 && (
                <nav
                    className="payments-pagination-controls"
                    aria-label="Payment records pagination"
                >
                    {links.map((link, index) => {
                        const isPrevious = index === 0;
                        const isNext = index === links.length - 1;

                        const isEllipsis =
                            link.label === "..." ||
                            link.label === "…";

                        const label = isPrevious
                            ? "Previous page"
                            : isNext
                                ? "Next page"
                                : `Page ${link.label}`;

                        const content = isPrevious ? (
                            <ChevronLeft
                                size={16}
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />
                        ) : isNext ? (
                            <ChevronRight
                                size={16}
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />
                        ) : (
                            link.label
                        );

                        if (isEllipsis) {
                            return (
                                <span
                                    key={index}
                                    className="payments-pagination-ellipsis"
                                    aria-hidden="true"
                                >
                                    ...
                                </span>
                            );
                        }

                        if (!link.url || link.active) {
                            return (
                                <span
                                    key={index}
                                    className={`payments-pagination-button ${
                                        link.active
                                            ? "active"
                                            : "disabled"
                                    }`}
                                    aria-current={
                                        link.active
                                            ? "page"
                                            : undefined
                                    }
                                    aria-disabled={
                                        !link.url
                                            ? true
                                            : undefined
                                    }
                                    aria-label={label}
                                >
                                    {content}
                                </span>
                            );
                        }

                        return (
                            <Link
                                key={index}
                                href={link.url}
                                preserveScroll
                                preserveState
                                className="payments-pagination-button"
                                aria-label={label}
                            >
                                {content}
                            </Link>
                        );
                    })}
                </nav>
            )}

            <div className="payments-pagination-page">
                Page {formatNumber(currentPage)} of{" "}
                {formatNumber(lastPage)}
            </div>
        </div>
    );
}