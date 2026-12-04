import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { router } from "@inertiajs/react";

const REPORT_URL = "/reports/inventory";

const DEFAULT_REPORT = "overview";

const VALID_REPORTS = [
    "overview",
    "stock-in",
    "stock-out",
    "stock-movements",
    "stock-alerts",
];

const REPORT_FILTER_FIELDS = {
    overview: [
        "search",
        "category_id",
        "status",
    ],

    "stock-in": [
        "search",
        "category_id",
        "supplier_id",
        "date_from",
        "date_to",
    ],

    "stock-out": [
        "search",
        "category_id",
        "date_from",
        "date_to",
    ],

    "stock-movements": [
        "search",
        "category_id",
        "movement_type",
        "date_from",
        "date_to",
    ],

    "stock-alerts": [
        "search",
        "category_id",
        "status",
    ],
};

const EMPTY_FILTERS = {
    search: "",
    category_id: "",
    supplier_id: "",
    status: "",
    movement_type: "",
    date_from: "",
    date_to: "",
};

const VALID_STATUSES = [
    "in-stock",
    "low-stock",
    "out-of-stock",
    "archived",
];

const VALID_ALERT_STATUSES = [
    "low-stock",
    "out-of-stock",
];

const VALID_MOVEMENT_TYPES = [
    "stock_in",
    "stock_out",
    "sale",
];

function normalizeReport(report) {
    return VALID_REPORTS.includes(report)
        ? report
        : DEFAULT_REPORT;
}

function normalizeValue(value) {
    if (value === null || value === undefined) {
        return "";
    }

    return String(value).trim();
}

function normalizeSearch(value) {
    return normalizeValue(value).slice(0, 100);
}

function normalizeFilters(
    report,
    filters = {}
) {
    const activeReport = normalizeReport(report);

    const allowedFields =
        REPORT_FILTER_FIELDS[activeReport];

    const normalized = {
        ...EMPTY_FILTERS,
        report: activeReport,
    };

    allowedFields.forEach((field) => {
        normalized[field] =
            field === "search"
                ? normalizeSearch(filters[field])
                : normalizeValue(filters[field]);
    });

    if (
        normalized.status &&
        !VALID_STATUSES.includes(
            normalized.status
        )
    ) {
        normalized.status = "";
    }

    if (
        activeReport === "stock-alerts" &&
        !VALID_ALERT_STATUSES.includes(
            normalized.status
        )
    ) {
        normalized.status = "";
    }

    if (
        normalized.movement_type &&
        !VALID_MOVEMENT_TYPES.includes(
            normalized.movement_type
        )
    ) {
        normalized.movement_type = "";
    }

    return normalized;
}

function buildQueryParams(
    report,
    filters = {},
    page = 1
) {
    const normalized = normalizeFilters(
        report,
        filters
    );

    const params = {
        report: normalized.report,
    };

    REPORT_FILTER_FIELDS[
        normalized.report
    ].forEach((field) => {
        if (normalized[field] !== "") {
            params[field] = normalized[field];
        }
    });

    const pageNumber = Number(page);

    if (
        Number.isInteger(pageNumber) &&
        pageNumber > 1
    ) {
        params.page = pageNumber;
    }

    return params;
}

function areFiltersEqual(
    report,
    first = {},
    second = {}
) {
    const firstFilters = normalizeFilters(
        report,
        first
    );

    const secondFilters = normalizeFilters(
        report,
        second
    );

    return REPORT_FILTER_FIELDS[report].every(
        (field) =>
            firstFilters[field] ===
            secondFilters[field]
    );
}

export default function useReportFilters({
    report = DEFAULT_REPORT,
    filters = {},
    records = {},
} = {}) {
    const activeReport = normalizeReport(
        report || filters.report
    );

    const appliedFilters = normalizeFilters(
        activeReport,
        filters
    );

    const appliedSearch = appliedFilters.search;

    const currentPage = Math.max(
        1,
        Number(records.current_page) || 1
    );

    const lastPage = Math.max(
        1,
        Number(records.last_page) || 1
    );

    const [search, setSearch] = useState(
        appliedSearch
    );

    const [isLoading, setIsLoading] =
        useState(false);

    const [errors, setErrors] = useState({});

    const requestLock = useRef(false);

    const mountedRef = useRef(true);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
        };
    }, []);

    useEffect(() => {
        setSearch(appliedSearch);
    }, [activeReport, appliedSearch]);

    const visitReport = useCallback(
        ({
            nextReport = activeReport,
            nextFilters = appliedFilters,
            page = 1,
            preserveScroll = true,
            replace = true,
        } = {}) => {
            if (requestLock.current) {
                return false;
            }

            const normalizedReport =
                normalizeReport(nextReport);

            const normalizedFilters =
                normalizeFilters(
                    normalizedReport,
                    nextFilters
                );

            if (
                normalizedFilters.date_from &&
                normalizedFilters.date_to &&
                normalizedFilters.date_from >
                    normalizedFilters.date_to
            ) {
                setErrors({
                    date_to:
                        "The end date must be on or after the start date.",
                });

                return false;
            }

            const params = buildQueryParams(
                normalizedReport,
                normalizedFilters,
                page
            );

            requestLock.current = true;

            setIsLoading(true);
            setErrors({});

            const finishRequest = () => {
                requestLock.current = false;

                if (mountedRef.current) {
                    setIsLoading(false);
                }
            };

            try {
                router.get(
                    REPORT_URL,
                    params,
                    {
                        preserveState: true,
                        preserveScroll,
                        replace,

                        onSuccess: () => {
                            if (mountedRef.current) {
                                setErrors({});
                            }
                        },

                        onError: (responseErrors) => {
                            if (mountedRef.current) {
                                setErrors(
                                    responseErrors || {}
                                );
                            }
                        },

                        onCancel: finishRequest,

                        onFinish: finishRequest,
                    }
                );
            } catch (error) {
                finishRequest();

                if (mountedRef.current) {
                    setErrors({
                        request:
                            "Unable to load the inventory report.",
                    });
                }

                return false;
            }

            return true;
        },
        [activeReport, appliedFilters]
    );

    const handleReportChange = useCallback(
        (nextReport) => {
            if (
                requestLock.current ||
                !VALID_REPORTS.includes(nextReport) ||
                nextReport === activeReport
            ) {
                return;
            }

            const nextFilters = {
                ...EMPTY_FILTERS,

                search: appliedFilters.search,

                category_id:
                    appliedFilters.category_id,
            };

            const currentFields =
                REPORT_FILTER_FIELDS[
                    activeReport
                ];

            const nextFields =
                REPORT_FILTER_FIELDS[
                    nextReport
                ];

            const currentHasDates =
                currentFields.includes(
                    "date_from"
                );

            const nextHasDates =
                nextFields.includes(
                    "date_from"
                );

            if (
                currentHasDates &&
                nextHasDates
            ) {
                nextFilters.date_from =
                    appliedFilters.date_from;

                nextFilters.date_to =
                    appliedFilters.date_to;
            }

            const currentHasStatus =
                currentFields.includes(
                    "status"
                );

            const nextHasStatus =
                nextFields.includes(
                    "status"
                );

            if (
                currentHasStatus &&
                nextHasStatus
            ) {
                nextFilters.status =
                    appliedFilters.status;
            }

            const normalized =
                normalizeFilters(
                    nextReport,
                    nextFilters
                );

            setSearch(normalized.search);

            visitReport({
                nextReport,
                nextFilters: normalized,
                page: 1,
                preserveScroll: true,
                replace: false,
            });
        },
        [
            activeReport,
            appliedFilters,
            visitReport,
        ]
    );

    const handleSearchChange = useCallback(
        (value) => {
            if (requestLock.current) {
                return;
            }

            setSearch(
                String(value ?? "").slice(
                    0,
                    100
                )
            );
        },
        []
    );

    const handleSearchSubmit = useCallback(
        (value = search) => {
            if (requestLock.current) {
                return;
            }

            const normalizedSearch =
                normalizeSearch(value);

            setSearch(normalizedSearch);

            if (
                normalizedSearch ===
                appliedSearch
            ) {
                return;
            }

            visitReport({
                nextFilters: {
                    ...appliedFilters,
                    search: normalizedSearch,
                },
                page: 1,
            });
        },
        [
            search,
            appliedSearch,
            appliedFilters,
            visitReport,
        ]
    );

    const handleClearSearch = useCallback(
        () => {
            if (requestLock.current) {
                return;
            }

            setSearch("");

            if (!appliedSearch) {
                return;
            }

            visitReport({
                nextFilters: {
                    ...appliedFilters,
                    search: "",
                },
                page: 1,
            });
        },
        [
            appliedSearch,
            appliedFilters,
            visitReport,
        ]
    );

    const handleFilterChange = useCallback(
        (field, value) => {
            if (requestLock.current) {
                return;
            }

            const allowedFields =
                REPORT_FILTER_FIELDS[
                    activeReport
                ];

            if (
                !allowedFields.includes(field) ||
                field === "search" ||
                field === "date_from" ||
                field === "date_to"
            ) {
                return;
            }

            const nextFilters =
                normalizeFilters(
                    activeReport,
                    {
                        ...appliedFilters,
                        [field]: value,
                    }
                );

            if (
                areFiltersEqual(
                    activeReport,
                    appliedFilters,
                    nextFilters
                )
            ) {
                return;
            }

            visitReport({
                nextFilters,
                page: 1,
            });
        },
        [
            activeReport,
            appliedFilters,
            visitReport,
        ]
    );

    const handleDateRangeChange =
        useCallback(
            (
                dateFrom = "",
                dateTo = ""
            ) => {
                if (requestLock.current) {
                    return;
                }

                const allowedFields =
                    REPORT_FILTER_FIELDS[
                        activeReport
                    ];

                if (
                    !allowedFields.includes(
                        "date_from"
                    )
                ) {
                    return;
                }

                const normalizedFrom =
                    normalizeValue(dateFrom);

                const normalizedTo =
                    normalizeValue(dateTo);

                if (
                    normalizedFrom &&
                    normalizedTo &&
                    normalizedFrom >
                        normalizedTo
                ) {
                    setErrors({
                        date_to:
                            "The end date must be on or after the start date.",
                    });

                    return;
                }

                const nextFilters = {
                    ...appliedFilters,

                    date_from:
                        normalizedFrom,

                    date_to:
                        normalizedTo,
                };

                if (
                    areFiltersEqual(
                        activeReport,
                        appliedFilters,
                        nextFilters
                    )
                ) {
                    setErrors({});
                    return;
                }

                visitReport({
                    nextFilters,
                    page: 1,
                });
            },
            [
                activeReport,
                appliedFilters,
                visitReport,
            ]
        );

    const handleResetFilters = useCallback(
        () => {
            if (requestLock.current) {
                return;
            }

            setSearch("");
            setErrors({});

            const nextFilters = {
                ...EMPTY_FILTERS,
            };

            if (
                areFiltersEqual(
                    activeReport,
                    appliedFilters,
                    nextFilters
                ) &&
                currentPage === 1
            ) {
                return;
            }

            visitReport({
                nextFilters,
                page: 1,
            });
        },
        [
            activeReport,
            appliedFilters,
            currentPage,
            visitReport,
        ]
    );

    const handlePageChange = useCallback(
        (page) => {
            const nextPage = Number(page);

            if (
                requestLock.current ||
                !Number.isInteger(nextPage) ||
                nextPage < 1 ||
                nextPage > lastPage ||
                nextPage === currentPage
            ) {
                return;
            }

            visitReport({
                nextFilters: appliedFilters,
                page: nextPage,
                preserveScroll: true,
                replace: false,
            });
        },
        [
            appliedFilters,
            currentPage,
            lastPage,
            visitReport,
        ]
    );

    const hasActiveFilters =
        REPORT_FILTER_FIELDS[
            activeReport
        ].some(
            (field) =>
                appliedFilters[field] !== ""
        );

    const hasPendingSearch =
        normalizeSearch(search) !==
        appliedSearch;

    return {
        report: activeReport,

        filters: appliedFilters,

        search,

        isLoading,

        errors,

        currentPage,

        lastPage,

        hasActiveFilters,

        hasPendingSearch,

        handleReportChange,

        handleSearchChange,

        handleSearchSubmit,

        handleClearSearch,

        handleFilterChange,

        handleDateRangeChange,

        handleResetFilters,

        handlePageChange,
    };
}