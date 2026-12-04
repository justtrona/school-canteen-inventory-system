const currencyFormatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const unitCostFormatter = new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
});

const numberFormatter = new Intl.NumberFormat("en-PH", {
    maximumFractionDigits: 3,
});

const dateFormatter = new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Manila",
});

const stockStatusLabels = {
    "in-stock": "In Stock",
    "low-stock": "Low Stock",
    "out-of-stock": "Out of Stock",
    archived: "Archived",
};

const movementTypeLabels = {
    stock_in: "Stock In",
    stock_out: "Stock Out",
    sale: "Sale",
    in: "Stock In",
    out: "Stock Out",
};

const unitLabels = {
    pcs: "pcs",
    bottle: "bottle",
    pack: "pack",
    box: "box",
    kg: "kg",
    g: "g",
    l: "L",
    ml: "mL",
};

export function isValidNumber(value) {
    if (
        typeof value !== "number" &&
        typeof value !== "string"
    ) {
        return false;
    }

    if (
        typeof value === "string" &&
        value.trim() === ""
    ) {
        return false;
    }

    return Number.isFinite(Number(value));
}

export function toNumber(value) {
    return isValidNumber(value)
        ? Number(value)
        : null;
}

export function formatCurrency(value) {
    const number = toNumber(value);

    return number === null
        ? "N/A"
        : currencyFormatter.format(number);
}

export function formatUnitCost(value) {
    const number = toNumber(value);

    return number === null
        ? "N/A"
        : unitCostFormatter.format(number);
}

export function formatNumber(value) {
    const number = toNumber(value);

    return number === null
        ? "—"
        : numberFormatter.format(number);
}

export function formatUnit(unit) {
    if (!unit || unit === "unspecified") {
        return "";
    }

    const normalizedUnit = String(unit).trim();

    return (
        unitLabels[normalizedUnit.toLowerCase()] ??
        normalizedUnit
    );
}

export function formatQuantity(value, unit = "") {
    const number = toNumber(value);

    if (number === null) {
        return "—";
    }

    const formattedQuantity =
        numberFormatter.format(number);

    const formattedUnit = formatUnit(unit);

    return formattedUnit
        ? `${formattedQuantity} ${formattedUnit}`
        : formattedQuantity;
}

export function formatSignedQuantity(
    value,
    unit = ""
) {
    const number = toNumber(value);

    if (number === null) {
        return "—";
    }

    const prefix = number > 0 ? "+" : "";

    return `${prefix}${formatQuantity(
        number,
        unit
    )}`;
}

export function formatStockQuantities(
    quantities = [],
    quantityKey = "quantity"
) {
    if (
        !Array.isArray(quantities) ||
        quantities.length === 0
    ) {
        return "0";
    }

    const formattedQuantities = quantities
        .filter((item) =>
            isValidNumber(item?.[quantityKey])
        )
        .map((item) =>
            formatQuantity(
                item[quantityKey],
                item.unit
            )
        );

    return formattedQuantities.length
        ? formattedQuantities.join(" · ")
        : "—";
}

function parseDate(value) {
    if (!value) {
        return null;
    }

    if (value instanceof Date) {
        return Number.isNaN(value.getTime())
            ? null
            : value;
    }

    const normalizedValue = String(value).trim();

    let dateValue = normalizedValue;

    if (/^\d{4}-\d{2}-\d{2}$/.test(normalizedValue)) {
        dateValue = `${normalizedValue}T00:00:00+08:00`;
    } else if (
        /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(
            normalizedValue
        )
    ) {
        dateValue =
            normalizedValue.replace(" ", "T") + "Z";
    }

    const date = new Date(dateValue);

    return Number.isNaN(date.getTime())
        ? null
        : date;
}

export function formatDate(value) {
    const date = parseDate(value);

    return date
        ? dateFormatter.format(date)
        : "—";
}

export function formatDateTime(value) {
    const date = parseDate(value);

    return date
        ? dateTimeFormatter.format(date)
        : "—";
}

export function formatDateRange(
    dateFrom,
    dateTo
) {
    if (!dateFrom && !dateTo) {
        return "All Time";
    }

    if (dateFrom && !dateTo) {
        return `From ${formatDate(dateFrom)}`;
    }

    if (!dateFrom && dateTo) {
        return `Until ${formatDate(dateTo)}`;
    }

    if (dateFrom === dateTo) {
        return formatDate(dateFrom);
    }

    return `${formatDate(dateFrom)} – ${formatDate(
        dateTo
    )}`;
}

export function formatStockStatus(status) {
    return stockStatusLabels[status] ?? "Unknown";
}

export function getStockStatusClass(status) {
    switch (status) {
        case "in-stock":
            return "inventory-report-status-in-stock";

        case "low-stock":
            return "inventory-report-status-low-stock";

        case "out-of-stock":
            return "inventory-report-status-out-of-stock";

        case "archived":
            return "inventory-report-status-archived";

        default:
            return "inventory-report-status-default";
    }
}

export function formatMovementType(type) {
    if (!type) {
        return "Unknown";
    }

    return (
        movementTypeLabels[type] ??
        String(type)
            .replace(/_/g, " ")
            .replace(/\b\w/g, (character) =>
                character.toUpperCase()
            )
    );
}

export function getMovementTypeClass(type) {
    switch (type) {
        case "stock_in":
        case "in":
            return "inventory-report-movement-in";

        case "stock_out":
        case "out":
            return "inventory-report-movement-out";

        case "sale":
            return "inventory-report-movement-sale";

        default:
            return "inventory-report-movement-default";
    }
}

export function getValueStatus(value) {
    const number = toNumber(value);

    if (number === null) {
        return "unavailable";
    }

    if (number > 0) {
        return "positive";
    }

    if (number < 0) {
        return "negative";
    }

    return "default";
}

export function getValueClass(value) {
    return `inventory-report-value-${getValueStatus(
        value
    )}`;
}

export function getQuantityChangeClass(value) {
    return getValueClass(value);
}

export function formatPercentage(value) {
    const number = toNumber(value);

    return number === null
        ? "N/A"
        : `${number.toFixed(2)}%`;
}