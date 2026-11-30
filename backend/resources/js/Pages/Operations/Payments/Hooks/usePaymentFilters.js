import { useEffect, useState } from "react";
import { router } from "@inertiajs/react";

export default function usePaymentFilters(filters = {}) {
    const currentSearch = filters.search ?? "";
    const currentStatus = filters.status ?? "all";
    const currentPaymentMethod = filters.payment_method ?? "all";
    const currentDateFrom = filters.date_from ?? "";
    const currentDateTo = filters.date_to ?? "";

    const [search, setSearch] = useState(currentSearch);
    const [status, setStatus] = useState(currentStatus);

    const [paymentMethod, setPaymentMethod] = useState(
        currentPaymentMethod
    );

    const [dateFrom, setDateFrom] = useState(currentDateFrom);
    const [dateTo, setDateTo] = useState(currentDateTo);
    const [dateError, setDateError] = useState("");

    useEffect(() => {
        setSearch(currentSearch);
    }, [currentSearch]);

    useEffect(() => {
        setStatus(currentStatus);
    }, [currentStatus]);

    useEffect(() => {
        setPaymentMethod(currentPaymentMethod);
    }, [currentPaymentMethod]);

    useEffect(() => {
        setDateFrom(currentDateFrom);
        setDateTo(currentDateTo);
        setDateError("");
    }, [currentDateFrom, currentDateTo]);

    const applyFilters = (
        nextSearch,
        nextStatus,
        nextPaymentMethod,
        nextDateFrom = currentDateFrom,
        nextDateTo = currentDateTo
    ) => {
        const params = {};
        const cleanedSearch = nextSearch.trim();

        if (
            nextDateFrom &&
            nextDateTo &&
            nextDateFrom > nextDateTo
        ) {
            setDateError(
                "The ending date must not be earlier than the starting date."
            );

            return;
        }

        setDateError("");

        if (cleanedSearch) {
            params.search = cleanedSearch;
        }

        if (nextStatus !== "all") {
            params.status = nextStatus;
        }

        if (nextPaymentMethod !== "all") {
            params.payment_method = nextPaymentMethod;
        }

        if (nextDateFrom) {
            params.date_from = nextDateFrom;
        }

        if (nextDateTo) {
            params.date_to = nextDateTo;
        }

        router.get("/payments", params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,

            onSuccess: () => {
                setSearch(cleanedSearch);
                setStatus(nextStatus);
                setPaymentMethod(nextPaymentMethod);
            },

            onError: (errors) => {
                if (errors.date_from || errors.date_to) {
                    setDateError(
                        errors.date_from || errors.date_to
                    );
                }
            },
        });
    };

    const handleSearch = (event) => {
        event?.preventDefault();

        applyFilters(
            search,
            status,
            paymentMethod
        );
    };

    const handleStatusChange = (value) => {
        const nextStatus =
            typeof value === "string"
                ? value
                : value.target.value;

        applyFilters(
            currentSearch,
            nextStatus,
            currentPaymentMethod
        );
    };

    const handlePaymentMethodChange = (value) => {
        const nextPaymentMethod =
            typeof value === "string"
                ? value
                : value.target.value;

        applyFilters(
            currentSearch,
            currentStatus,
            nextPaymentMethod
        );
    };

    const handleDateFromChange = (value) => {
        const nextDateFrom =
            typeof value === "string"
                ? value
                : value.target.value;

        setDateFrom(nextDateFrom);
        setDateError("");
    };

    const handleDateToChange = (value) => {
        const nextDateTo =
            typeof value === "string"
                ? value
                : value.target.value;

        setDateTo(nextDateTo);
        setDateError("");
    };

    const handleApplyDateFilters = (event) => {
        event?.preventDefault();

        applyFilters(
            currentSearch,
            currentStatus,
            currentPaymentMethod,
            dateFrom,
            dateTo
        );
    };

    const clearSearch = () => {
        setSearch("");

        applyFilters(
            "",
            currentStatus,
            currentPaymentMethod
        );
    };

    const clearDateFilters = () => {
        setDateFrom("");
        setDateTo("");
        setDateError("");

        applyFilters(
            currentSearch,
            currentStatus,
            currentPaymentMethod,
            "",
            ""
        );
    };

    const clearFilters = () => {
        setSearch("");
        setStatus("all");
        setPaymentMethod("all");
        setDateFrom("");
        setDateTo("");
        setDateError("");

        applyFilters(
            "",
            "all",
            "all",
            "",
            ""
        );
    };

    const hasActiveFilters =
        currentSearch !== "" ||
        currentStatus !== "all" ||
        currentPaymentMethod !== "all" ||
        currentDateFrom !== "" ||
        currentDateTo !== "";

    const hasActiveDateFilters =
        currentDateFrom !== "" ||
        currentDateTo !== "";

    const hasPendingDateChanges =
        dateFrom !== currentDateFrom ||
        dateTo !== currentDateTo;

    return {
        search,
        setSearch,

        status,
        paymentMethod,

        dateFrom,
        dateTo,
        dateError,

        handleSearch,
        handleStatusChange,
        handlePaymentMethodChange,
        handleDateFromChange,
        handleDateToChange,
        handleApplyDateFilters,

        clearSearch,
        clearDateFilters,
        clearFilters,

        hasActiveFilters,
        hasActiveDateFilters,
        hasPendingDateChanges,
    };
}