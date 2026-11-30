import React from "react";
import { Search, X } from "lucide-react";

export default function CapitalSearch({ filters = {} }) {
    const {
        search = "",
        setSearch,
        submitSearch,
        clearSearch,
        isLoading = false,
    } = filters;

    const handleSubmit = (event) => {
        event.preventDefault();

        if (isLoading) {
            return;
        }

        submitSearch?.();
    };

    const handleClear = () => {
        if (isLoading) {
            return;
        }

        clearSearch?.();
    };

    return (
        <form
            className="capital-search"
            onSubmit={handleSubmit}
            role="search"
            aria-label="Search product capital records"
        >
            <div className="capital-search-input-wrapper">
                <Search
                    size={19}
                    strokeWidth={1.8}
                    className="capital-search-icon"
                    aria-hidden="true"
                />

                <input
                    type="search"
                    name="search"
                    value={search}
                    onChange={(event) =>
                        setSearch?.(event.target.value)
                    }
                    placeholder="Search product name or SKU..."
                    className="capital-search-input"
                    aria-label="Search by product name or SKU"
                    maxLength={100}
                    autoComplete="off"
                    disabled={isLoading}
                />

                {search !== "" && (
                    <button
                        type="button"
                        className="capital-search-clear"
                        onClick={handleClear}
                        disabled={isLoading}
                        aria-label="Clear search"
                        title="Clear search"
                    >
                        <X
                            size={17}
                            strokeWidth={1.8}
                            aria-hidden="true"
                        />
                    </button>
                )}
            </div>

            <button
                type="submit"
                className="capital-search-button"
                disabled={isLoading}
            >
                <Search
                    size={17}
                    strokeWidth={1.8}
                    aria-hidden="true"
                />

                <span>
                    {isLoading ? "Searching..." : "Search"}
                </span>
            </button>
        </form>
    );
}