import React from "react";
import { Search, X } from "lucide-react";

export default function PaymentSearch({
    search = "",
    setSearch,
    onSubmit,
    onClear,
}) {
    return (
        <form
            className="payments-search-form"
            onSubmit={onSubmit}
        >
            <div className="payments-search-control">
                <Search
                    size={16}
                    strokeWidth={1.8}
                    aria-hidden="true"
                />

                <input
                    type="text"
                    value={search}
                    onChange={(event) =>
                        setSearch(event.target.value)
                    }
                    placeholder="Search order, reference, or cashier..."
                    aria-label="Search by order number, reference number, or cashier name"
                    maxLength={100}
                />

                {search !== "" && (
                    <button
                        type="button"
                        className="payments-search-clear"
                        onClick={onClear}
                        aria-label="Clear search"
                        title="Clear search"
                    >
                        <X size={15} strokeWidth={1.8} />
                    </button>
                )}
            </div>

            <button
                type="submit"
                className="payments-search-button"
            >
                Search
            </button>
        </form>
    );
}