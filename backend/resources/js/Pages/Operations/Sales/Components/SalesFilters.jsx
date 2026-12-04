import React from "react";

import {
    Search,
    RotateCcw,
} from "lucide-react";

export default function SalesFilters({
    controls,
}) {
    const search = controls.search ?? "";

    const isLoading =
        controls.isLoading ?? false;

    const showClearButton =
        controls.hasActiveFilters ||
        search.length > 0;

    return (
        <div className="sales-filter-container">
            <form
                className="sales-toolbar"
                onSubmit={controls.handleSubmit}
                aria-label="Filter sales transactions"
                aria-busy={isLoading}
            >
                <div className="sales-search-control">
                    <Search
                        size={16}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />

                    <input
                        type="text"
                        value={search}
                        onChange={(event) =>
                            controls.setSearch(
                                event.target.value
                            )
                        }
                        placeholder="Search transaction number..."
                        aria-label="Search sales transactions"
                        maxLength={100}
                        autoComplete="off"
                        disabled={isLoading}
                    />
                </div>

                <button
                    type="submit"
                    className="sales-search-button"
                    disabled={isLoading}
                >
                    {isLoading
                        ? "Loading..."
                        : "Search"}
                </button>

                {showClearButton && (
                    <button
                        type="button"
                        className="sales-clear-button"
                        onClick={controls.clearFilters}
                        disabled={isLoading}
                        aria-label="Clear transaction search"
                        title="Clear search"
                    >
                        <RotateCcw
                            size={14}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />

                        Clear
                    </button>
                )}
            </form>
        </div>
    );
}