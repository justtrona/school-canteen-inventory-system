import { useEffect, useRef, useState } from "react";
import { router } from "@inertiajs/react";

const validPeriods = [
    "daily",
    "weekly",
    "monthly",
    "yearly",
    "custom",
    "all",
];

const navigablePeriods = [
    "daily",
    "weekly",
    "monthly",
    "yearly",
];

export default function useSalesFilters(
    filters = {},
    reportingPeriod = {}
) {
    const currentSearch = filters.search ?? "";

    const currentPeriod = validPeriods.includes(
        filters.period
    )
        ? filters.period
        : "daily";

    const currentDate =
        filters.date ||
        reportingPeriod.date ||
        reportingPeriod.today ||
        "";

    const currentFrom = filters.date_from ?? "";
    const currentTo = filters.date_to ?? "";

    const [search, setSearch] = useState(currentSearch);
    const [dateFrom, setDateFrom] = useState(currentFrom);
    const [dateTo, setDateTo] = useState(currentTo);
    const [isLoading, setIsLoading] = useState(false);

    const requestInProgress = useRef(false);

    useEffect(() => {
        setSearch(currentSearch);
    }, [currentSearch]);

    useEffect(() => {
        setDateFrom(currentFrom);
        setDateTo(currentTo);
    }, [
        currentPeriod,
        currentDate,
        currentFrom,
        currentTo,
    ]);

    const visitSales = (params) => {
        if (requestInProgress.current) {
            return;
        }

        requestInProgress.current = true;
        setIsLoading(true);

        router.get("/sales", params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,

            onFinish: () => {
                requestInProgress.current = false;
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

        const normalizedSearch = String(
            searchValue ?? ""
        ).trim();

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
                : value?.target?.value;

        if (
            !validPeriods.includes(period) ||
            period === currentPeriod ||
            requestInProgress.current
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

                    from:
                        reportingPeriod.startDate ||
                        currentFrom ||
                        today,

                    to:
                        reportingPeriod.endDate ||
                        currentTo ||
                        today,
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
                : value?.target?.value;

        if (
            !date ||
            date === currentDate ||
            requestInProgress.current ||
            !navigablePeriods.includes(currentPeriod)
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
            requestInProgress.current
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
            requestInProgress.current
        ) {
            return;
        }

        handleDateChange(
            reportingPeriod.nextDate
        );
    };

    const handleToday = () => {
        const today = reportingPeriod.today;

        if (
            !today ||
            requestInProgress.current
        ) {
            return;
        }

        if (
            currentPeriod === "daily" &&
            currentDate === today
        ) {
            return;
        }

        visitSales(
            buildParams({
                period: "daily",
                date: today,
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

    const hasPendingDateChanges = Boolean(
        dateFrom !== currentFrom ||
        dateTo !== currentTo
    );

    const handleSubmit = (event) => {
        event?.preventDefault();

        if (requestInProgress.current) {
            return;
        }

        const normalizedSearch = search.trim();

        if (normalizedSearch === currentSearch) {
            setSearch(normalizedSearch);
            return;
        }

        setSearch(normalizedSearch);

        visitSales(
            buildParams({
                searchValue: normalizedSearch,
            })
        );
    };

    const applyCustomRange = (event) => {
        event?.preventDefault();

        if (
            requestInProgress.current ||
            invalidDateRange ||
            !dateFrom ||
            !dateTo
        ) {
            return;
        }

        if (
            currentPeriod === "custom" &&
            !hasPendingDateChanges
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
        if (requestInProgress.current) {
            return;
        }

        setSearch("");

        if (!currentSearch) {
            return;
        }

        visitSales(
            buildParams({
                searchValue: "",
            })
        );
    };

    const resetReportingPeriod = () => {
        handleToday();
    };

    const hasActiveFilters = Boolean(
        currentSearch
    );

    const hasCustomRange =
        currentPeriod === "custom";

    const canNavigatePeriods =
        navigablePeriods.includes(currentPeriod);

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
        hasPendingDateChanges,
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