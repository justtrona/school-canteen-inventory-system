import { useEffect, useState } from "react";
import { router } from "@inertiajs/react";

export default function useSalesFilters(
    filters = {},
    reportingPeriod = {}
) {
    const currentSearch = filters.search ?? "";
    const currentPeriod = filters.period ?? "daily";
    const currentDate = filters.date ?? "";
    const currentFrom = filters.date_from ?? "";
    const currentTo = filters.date_to ?? "";

    const [search, setSearch] = useState(currentSearch);
    const [dateFrom, setDateFrom] = useState(currentFrom);
    const [dateTo, setDateTo] = useState(currentTo);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        setSearch(currentSearch);
        setDateFrom(currentFrom);
        setDateTo(currentTo);
    }, [
        currentSearch,
        currentPeriod,
        currentDate,
        currentFrom,
        currentTo,
    ]);

    const visitSales = (params) => {
        router.get("/sales", params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,

            onStart: () => {
                setIsLoading(true);
            },

            onFinish: () => {
                setIsLoading(false);
            },
        });
    };

    const buildParams = ({
        searchValue = currentSearch,
        period = currentPeriod,
        date = currentDate,
        from = currentFrom,
        to = currentTo,
    } = {}) => {
        const params = {
            period,
        };

        const normalizedSearch = searchValue.trim();

        if (normalizedSearch) {
            params.search = normalizedSearch;
        }

        if (period === "custom") {
            if (from) {
                params.date_from = from;
            }

            if (to) {
                params.date_to = to;
            }
        } else if (period !== "all" && date) {
            params.date = date;
        }

        return params;
    };

    const handlePeriodChange = (value) => {
        const period =
            typeof value === "string"
                ? value
                : value.target.value;

        if (
            period === currentPeriod ||
            isLoading
        ) {
            return;
        }

        const today =
            reportingPeriod.today ||
            currentDate;

        if (period === "custom") {
            visitSales(
                buildParams({
                    period,
                    from: currentFrom || today,
                    to: currentTo || today,
                })
            );

            return;
        }

        visitSales(
            buildParams({
                period,
                date: today,
                from: "",
                to: "",
            })
        );
    };

    const handleDateChange = (value) => {
        const date =
            typeof value === "string"
                ? value
                : value.target.value;

        if (
            !date ||
            isLoading ||
            currentPeriod === "custom" ||
            currentPeriod === "all"
        ) {
            return;
        }

        visitSales(
            buildParams({
                date,
            })
        );
    };

    const handlePreviousPeriod = () => {
        if (
            !reportingPeriod.previousDate ||
            isLoading
        ) {
            return;
        }

        handleDateChange(
            reportingPeriod.previousDate
        );
    };

    const handleNextPeriod = () => {
        if (
            !reportingPeriod.nextDate ||
            isLoading
        ) {
            return;
        }

        handleDateChange(
            reportingPeriod.nextDate
        );
    };

    const handleToday = () => {
        if (
            !reportingPeriod.today ||
            isLoading
        ) {
            return;
        }

        visitSales(
            buildParams({
                period: "daily",
                date: reportingPeriod.today,
                from: "",
                to: "",
            })
        );
    };

    const invalidDateRange = Boolean(
        dateFrom &&
        dateTo &&
        dateFrom > dateTo
    );

    const handleSubmit = (event) => {
        event?.preventDefault();

        if (isLoading) {
            return;
        }

        const datesChanged =
            dateFrom !== currentFrom ||
            dateTo !== currentTo;

        const useCustomRange =
            currentPeriod === "custom" ||
            datesChanged;

        if (
            useCustomRange &&
            invalidDateRange
        ) {
            return;
        }

        visitSales(
            buildParams({
                searchValue: search,

                period: useCustomRange
                    ? "custom"
                    : currentPeriod,

                from: dateFrom,
                to: dateTo,
            })
        );
    };

    const applyCustomRange = (event) => {
        event?.preventDefault();

        if (
            isLoading ||
            invalidDateRange ||
            !dateFrom ||
            !dateTo
        ) {
            return;
        }

        visitSales(
            buildParams({
                period: "custom",
                from: dateFrom,
                to: dateTo,
            })
        );
    };

    const clearFilters = () => {
        if (isLoading) {
            return;
        }

        setSearch("");
        setDateFrom(currentFrom);
        setDateTo(currentTo);

        visitSales(
            buildParams({
                searchValue: "",
            })
        );
    };

    const resetReportingPeriod = () => {
        if (isLoading) {
            return;
        }

        setSearch("");
        setDateFrom("");
        setDateTo("");

        visitSales({
            period: "daily",
        });
    };

    const hasActiveFilters = Boolean(
        currentSearch ||
        dateFrom !== currentFrom ||
        dateTo !== currentTo
    );

    const hasCustomRange =
        currentPeriod === "custom";

    const canNavigatePeriods = [
        "daily",
        "weekly",
        "monthly",
        "yearly",
    ].includes(currentPeriod);

    const canGoPrevious = Boolean(
        canNavigatePeriods &&
        reportingPeriod.previousDate
    );

    const canGoNext = Boolean(
        canNavigatePeriods &&
        reportingPeriod.nextDate
    );

    const canApplyCustomRange = Boolean(
        dateFrom &&
        dateTo &&
        !invalidDateRange &&
        !isLoading
    );

    return {
        search,
        setSearch,

        dateFrom,
        setDateFrom,

        dateTo,
        setDateTo,

        period: currentPeriod,

        selectedPeriod: currentPeriod,
        selectedDate: currentDate,

        reportingLabel:
            reportingPeriod.label ?? "",

        reportingPeriod,

        isLoading,

        hasActiveFilters,
        hasCustomRange,
        invalidDateRange,

        canNavigatePeriods,
        canGoPrevious,
        canGoNext,
        canApplyCustomRange,

        handleSubmit,
        clearFilters,

        handlePeriodChange,
        handleDateChange,

        handlePreviousPeriod,
        handleNextPeriod,
        handleToday,

        applyCustomRange,
        resetReportingPeriod,
    };
}