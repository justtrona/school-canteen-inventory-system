const currencyFormatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-PH", {
    maximumFractionDigits: 3,
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Manila",
});

const dateFormatter = new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeZone: "Asia/Manila",
});

const compactCurrencyFormatter = new Intl.NumberFormat(
    "en-PH",
    {
        style: "currency",
        currency: "PHP",
        notation: "compact",
        maximumFractionDigits: 1,
    }
);

export function isValidNumber(value) {
    return (
        (typeof value === "number" ||
            typeof value === "string") &&
        String(value).trim() !== "" &&
        Number.isFinite(Number(value))
    );
}

export function toNumber(value) {
    return isValidNumber(value)
        ? Number(value)
        : null;
}

export function formatCurrency(value) {
    const amount = toNumber(value);

    return amount === null
        ? "N/A"
        : currencyFormatter.format(amount);
}

export function formatFinancialValue(value) {
    return formatCurrency(value);
}

export function formatCompactCurrency(value) {
    const amount = toNumber(value);

    return amount === null
        ? "N/A"
        : compactCurrencyFormatter.format(amount);
}

export function formatNumber(value) {
    const amount = toNumber(value);

    return amount === null
        ? "—"
        : numberFormatter.format(amount);
}

export function formatQuantity(value) {
    return formatNumber(value);
}

export function formatPercentage(value) {
    const amount = toNumber(value);

    return amount === null
        ? "N/A"
        : `${amount.toFixed(2)}%`;
}

export function formatDateTime(value) {
    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return dateTimeFormatter.format(date);
}

export function formatDate(value) {
    if (!value) {
        return "—";
    }

    const normalizedValue =
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(value)
            ? `${value}T00:00:00+08:00`
            : value;

    const date = new Date(normalizedValue);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return dateFormatter.format(date);
}

export function formatPaymentMethods(methods = []) {
    if (!Array.isArray(methods)) {
        return "—";
    }

    const normalizedMethods = methods
        .filter(
            (method) =>
                typeof method === "string" &&
                method.trim() !== ""
        )
        .map((method) =>
            method
                .trim()
                .replace(/[_-]+/g, " ")
                .replace(/\s+/g, " ")
                .toLowerCase()
                .replace(/\b\w/g, (letter) =>
                    letter.toUpperCase()
                )
        );

    const uniqueMethods = [
        ...new Set(normalizedMethods),
    ];

    return uniqueMethods.length > 0
        ? uniqueMethods.join(", ")
        : "—";
}

export function getValueStatus(value) {
    const amount = toNumber(value);

    if (amount === null) {
        return "unavailable";
    }

    if (amount > 0) {
        return "positive";
    }

    if (amount < 0) {
        return "negative";
    }

    return "default";
}

export function getProfitClass(value) {
    return `sales-value-${getValueStatus(value)}`;
}