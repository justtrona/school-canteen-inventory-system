import { useEffect, useState, useRef } from "react";
import { router } from "@inertiajs/react";

const CAPITAL_URL = "/capital";

const DEFAULT_FILTERS = {
    search: "",
    categoryId: "",
    status: "all",
};

const VALID_STATUSES = [
    "all",
    "in_stock",
    "out_of_stock",
    "active",
    "inactive",
    "archived",
];

function normalizeFilters(filters = {}) {
    return {
        search: String(filters.search ?? ""),

        categoryId:
            filters.category_id !== null &&
            filters.category_id !== undefined
                ? String(filters.category_id)
                : "",

        status: VALID_STATUSES.includes(filters.status)
            ? filters.status
            : "all",
    };
}

function buildQuery(filters) {
    const query = {};

    const search = String(
        filters.search ?? ""
    ).trim();

    const categoryId = String(
        filters.categoryId ?? ""
    );

    const status = VALID_STATUSES.includes(filters.status)
        ? filters.status
        : "all";

    if (search !== "") {
        query.search = search;
    }

    if (categoryId !== "") {
        query.category_id = categoryId;
    }

    if (status !== "all") {
        query.status = status;
    }

    return query;
}

export default function useCapitalFilters(
    initialFilters = {}
) {
    const normalizedFilters =
        normalizeFilters(initialFilters);

    const [search, setSearch] = useState(
        normalizedFilters.search
    );

    const [categoryId, setCategoryId] = useState(
        normalizedFilters.categoryId
    );

    const [status, setStatus] = useState(
        normalizedFilters.status
    );

    const [appliedFilters, setAppliedFilters] =
        useState(normalizedFilters);

    const [isLoading, setIsLoading] =
        useState(false);

    const requestInProgress = useRef(false);
    const cancelTokenRef = useRef(null);
    const mountedRef = useRef(true);

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;

            cancelTokenRef.current?.cancel();
            cancelTokenRef.current = null;

            requestInProgress.current = false;
        };
    }, []);

    useEffect(() => {
        const updatedFilters =
            normalizeFilters(initialFilters);

        setSearch(updatedFilters.search);
        setCategoryId(updatedFilters.categoryId);
        setStatus(updatedFilters.status);
        setAppliedFilters(updatedFilters);
    }, [
        initialFilters.search,
        initialFilters.category_id,
        initialFilters.status,
    ]);

    const hasActiveFilters =
        appliedFilters.search !== "" ||
        appliedFilters.categoryId !== "" ||
        appliedFilters.status !== "all";

    const hasPendingChanges =
        search.trim() !== appliedFilters.search ||
        categoryId !== appliedFilters.categoryId ||
        status !== appliedFilters.status;

    const visitCapital = (nextFilters) => {
        if (requestInProgress.current) {
            return;
        }

        const cleanedFilters = {
            search: String(
                nextFilters.search ?? ""
            )
                .trim()
                .slice(0, 100),

            categoryId: String(
                nextFilters.categoryId ?? ""
            ),

            status: VALID_STATUSES.includes(
                nextFilters.status
            )
                ? nextFilters.status
                : "all",
        };

        const query = buildQuery(cleanedFilters);

        requestInProgress.current = true;
        setIsLoading(true);

        router.get(CAPITAL_URL, query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,

            only: [
                "summary",
                "products",
                "categories",
                "filters",
            ],

            onCancelToken: (cancelToken) => {
                cancelTokenRef.current = cancelToken;
            },

            onSuccess: (page) => {
                if (!mountedRef.current) {
                    return;
                }

                const serverFilters = normalizeFilters(
                    page.props.filters ?? {
                        search: cleanedFilters.search,
                        category_id:
                            cleanedFilters.categoryId,
                        status: cleanedFilters.status,
                    }
                );

                setSearch(serverFilters.search);
                setCategoryId(serverFilters.categoryId);
                setStatus(serverFilters.status);

                setAppliedFilters(serverFilters);
            },

            onFinish: () => {
                requestInProgress.current = false;
                cancelTokenRef.current = null;

                if (mountedRef.current) {
                    setIsLoading(false);
                }
            },
        });
    };

    const submitSearch = () => {
        visitCapital({
            search,
            categoryId: appliedFilters.categoryId,
            status: appliedFilters.status,
        });
    };

    const clearSearch = () => {
        visitCapital({
            search: "",
            categoryId: appliedFilters.categoryId,
            status: appliedFilters.status,
        });
    };

    const applyFilters = () => {
        visitCapital({
            search,
            categoryId,
            status,
        });
    };

    const clearFilters = () => {
        visitCapital({
            ...DEFAULT_FILTERS,
        });
    };

    return {
        search,
        setSearch,

        categoryId,
        setCategoryId,

        status,
        setStatus,

        appliedFilters,

        hasActiveFilters,
        hasPendingChanges,

        isLoading,

        submitSearch,
        clearSearch,

        applyFilters,
        clearFilters,
    };
}