import React from "react";
import {
    Search,
    RotateCcw,
} from "lucide-react";

export default function SalesFilters({
    controls,
}) {
    return (
        <div className="sales-filter-container">
            <form
                className="sales-toolbar"
                onSubmit={controls.handleSubmit}
                aria-busy={controls.isLoading}
            >
                <div className="sales-search-control">
                    <Search
                        size={16}
                        strokeWidth={1.8}
                    />

                    <input
                        type="text"
                        value={controls.search}
                        onChange={(event) =>
                            controls.setSearch(
                                event.target.value
                            )
                        }
                        placeholder="Search transaction number..."
                        aria-label="Search sales transactions"
                        maxLength={100}
                        disabled={controls.isLoading}
                    />
                </div>

                <button
                    type="submit"
                    className="sales-search-button"
                    disabled={
                        controls.isLoading ||
                        controls.invalidDateRange
                    }
                >
                    {controls.isLoading
                        ? "Loading..."
                        : "Search"}
                </button>

                {(controls.hasActiveFilters ||
                    controls.search.trim() !== "") && (
                    <button
                        type="button"
                        className="sales-clear-button"
                        onClick={controls.clearFilters}
                        disabled={controls.isLoading}
                    >
                        <RotateCcw size={14} />

                        Clear
                    </button>
                )}
            </form>
        </div>
    );
}