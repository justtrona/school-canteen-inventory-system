import React from "react";

import {
    Filter,
    RotateCcw,
    ChevronDown,
} from "lucide-react";

const statusOptions = [
    {
        value: "all",
        label: "All Statuses",
    },
    {
        value: "in_stock",
        label: "In Stock",
    },
    {
        value: "out_of_stock",
        label: "Out of Stock",
    },
    {
        value: "active",
        label: "Active",
    },
    {
        value: "inactive",
        label: "Inactive",
    },
    {
        value: "archived",
        label: "Archived",
    },
];

export default function CapitalFilters({
    categories = [],
    filters = {},
}) {
    const {
        categoryId = "",
        setCategoryId,
        status = "all",
        setStatus,
        applyFilters,
        clearFilters,
        hasActiveFilters = false,
        isLoading = false,
    } = filters;

    const categoryOptions = Array.isArray(categories)
        ? categories
        : [];

    const hasSelectedFilters =
        (categoryId !== "" && categoryId !== null) ||
        status !== "all";

    const canClearFilters =
        hasActiveFilters ||
        hasSelectedFilters ||
        Boolean(filters.search?.trim());

    const handleSubmit = (event) => {
        event.preventDefault();

        if (isLoading) {
            return;
        }

        applyFilters?.();
    };

    const handleClear = () => {
        if (isLoading) {
            return;
        }

        clearFilters?.();
    };

    return (
        <form
            className="capital-filters"
            onSubmit={handleSubmit}
            aria-label="Filter product capital records"
        >
            <div className="capital-filter-group">
                <label
                    htmlFor="capital-category-filter"
                    className="capital-filter-label"
                >
                    Category
                </label>

                <div className="capital-filter-select-wrapper">
                    <select
                        id="capital-category-filter"
                        name="category_id"
                        className="capital-filter-select"
                        value={categoryId ?? ""}
                        onChange={(event) =>
                            setCategoryId?.(
                                event.target.value
                            )
                        }
                        disabled={isLoading}
                    >
                        <option value="">
                            All Categories
                        </option>

                        {categoryOptions.map((category) => (
                            <option
                                key={category.id}
                                value={String(category.id)}
                            >
                                {category.name}
                            </option>
                        ))}
                    </select>

                    <ChevronDown
                        size={17}
                        strokeWidth={1.8}
                        className="capital-filter-chevron"
                        aria-hidden="true"
                    />
                </div>
            </div>

            <div className="capital-filter-group">
                <label
                    htmlFor="capital-status-filter"
                    className="capital-filter-label"
                >
                    Status
                </label>

                <div className="capital-filter-select-wrapper">
                    <select
                        id="capital-status-filter"
                        name="status"
                        className="capital-filter-select"
                        value={status}
                        onChange={(event) =>
                            setStatus?.(
                                event.target.value
                            )
                        }
                        disabled={isLoading}
                    >
                        {statusOptions.map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                            >
                                {option.label}
                            </option>
                        ))}
                    </select>

                    <ChevronDown
                        size={17}
                        strokeWidth={1.8}
                        className="capital-filter-chevron"
                        aria-hidden="true"
                    />
                </div>
            </div>

            <div className="capital-filter-actions">
                <button
                    type="submit"
                    className="capital-filter-apply-button"
                    disabled={isLoading}
                >
                    <Filter
                        size={17}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />

                    <span>
                        {isLoading
                            ? "Loading..."
                            : "Apply Filters"}
                    </span>
                </button>

                <button
                    type="button"
                    className="capital-filter-clear-button"
                    onClick={handleClear}
                    disabled={
                        isLoading || !canClearFilters
                    }
                    title="Clear search and all filters"
                    aria-label="Clear search and all filters"
                >
                    <RotateCcw
                        size={17}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />

                    <span>Clear Filters</span>
                </button>
            </div>
        </form>
    );
}