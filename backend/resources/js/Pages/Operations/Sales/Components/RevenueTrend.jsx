import React, { useId, useState } from "react";

import {
    TrendingUp,
    ChartNoAxesCombined,
    Info,
} from "lucide-react";

import {
    formatCurrency,
    formatCompactCurrency,
    formatNumber,
    toNumber,
} from "../Utils/formatters.js";

const SERIES = [
    {
        key: "revenue",
        label: "Revenue",
        color: "#16a34a",
    },
    {
        key: "costOfGoodsSold",
        label: "Cost of Goods Sold",
        color: "#64748b",
    },
    {
        key: "grossProfit",
        label: "Gross Profit",
        color: "#2563eb",
    },
];

const CHART_WIDTH = 1000;
const CHART_HEIGHT = 300;

const PADDING = {
    top: 25,
    right: 25,
    bottom: 45,
    left: 80,
};

function getGroupingLabel(grouping) {
    const labels = {
        hourly: "Hourly performance",
        daily: "Daily performance",
        monthly: "Monthly performance",
        yearly: "Yearly performance",
    };

    return labels[grouping] ?? "Sales performance";
}

function getChartScale(data, visibleSeries) {
    const values = data.flatMap((point) =>
        SERIES.filter(
            (series) => visibleSeries[series.key]
        )
            .map((series) =>
                toNumber(point[series.key])
            )
            .filter((value) => value !== null)
    );

    const minimum = Math.min(0, ...values);
    const maximum = Math.max(0, ...values);

    if (minimum === maximum) {
        return {
            min: 0,
            max: 100,
            ticks: [0, 25, 50, 75, 100],
        };
    }

    const range = maximum - minimum;
    const roughStep = range / 4;

    const magnitude = Math.pow(
        10,
        Math.floor(Math.log10(roughStep))
    );

    const normalizedStep =
        roughStep / magnitude;

    let step;

    if (normalizedStep <= 1) {
        step = magnitude;
    } else if (normalizedStep <= 2) {
        step = 2 * magnitude;
    } else if (normalizedStep <= 5) {
        step = 5 * magnitude;
    } else {
        step = 10 * magnitude;
    }

    const min =
        Math.floor(minimum / step) * step;

    const max =
        Math.ceil(maximum / step) * step;

    const ticks = [];

    const tickCount = Math.round(
        (max - min) / step
    );

    for (
        let index = 0;
        index <= tickCount;
        index++
    ) {
        ticks.push(
            Number(
                (min + index * step).toPrecision(12)
            )
        );
    }

    return {
        min,
        max,
        ticks,
    };
}

function buildLinePath(
    data,
    key,
    getX,
    getY
) {
    let path = "";
    let previousPointValid = false;

    data.forEach((point, index) => {
        const value = toNumber(point[key]);

        if (value === null) {
            previousPointValid = false;
            return;
        }

        const x = getX(index);
        const y = getY(value);

        path += `${
            previousPointValid ? "L" : "M"
        } ${x} ${y} `;

        previousPointValid = true;
    });

    return path.trim();
}

export default function RevenueTrend({
    trend = {},
}) {
    const chartId = useId();

    const data = Array.isArray(trend.data)
        ? trend.data
        : [];

    const [activeIndex, setActiveIndex] =
        useState(null);

    const [visibleSeries, setVisibleSeries] =
        useState({
            revenue: true,
            costOfGoodsSold: true,
            grossProfit: true,
        });

    const hasTransactions = data.some(
        (point) =>
            Number(point.transactions ?? 0) > 0
    );

    const hasIncompleteCost = data.some(
        (point) =>
            point.hasCompleteCost === false
    );

    const scale = getChartScale(
        data,
        visibleSeries
    );

    const plotWidth =
        CHART_WIDTH -
        PADDING.left -
        PADDING.right;

    const plotHeight =
        CHART_HEIGHT -
        PADDING.top -
        PADDING.bottom;

    const getX = (index) => {
        if (data.length <= 1) {
            return (
                PADDING.left + plotWidth / 2
            );
        }

        return (
            PADDING.left +
            (index / (data.length - 1)) *
                plotWidth
        );
    };

    const getY = (value) => {
        const range = scale.max - scale.min;

        return (
            PADDING.top +
            ((scale.max - value) / range) *
                plotHeight
        );
    };

    const zeroY = getY(0);

    const labelInterval = Math.max(
        1,
        Math.ceil(data.length / 8)
    );

    const selectedPoint =
        activeIndex !== null
            ? data[activeIndex]
            : null;

    const toggleSeries = (key) => {
        setVisibleSeries((previous) => {
            const enabledCount =
                Object.values(previous).filter(
                    Boolean
                ).length;

            if (
                previous[key] &&
                enabledCount === 1
            ) {
                return previous;
            }

            return {
                ...previous,
                [key]: !previous[key],
            };
        });
    };

    const handlePointerMove = (event) => {
        if (data.length === 0) {
            return;
        }

        const bounds =
            event.currentTarget.getBoundingClientRect();

        if (bounds.width === 0) {
            return;
        }

        const svgX =
            ((event.clientX - bounds.left) /
                bounds.width) *
            CHART_WIDTH;

        const relativeX =
            svgX - PADDING.left;

        const index = Math.round(
            (relativeX / plotWidth) *
                Math.max(0, data.length - 1)
        );

        const safeIndex = Math.max(
            0,
            Math.min(data.length - 1, index)
        );

        setActiveIndex(safeIndex);
    };

    const handleKeyDown = (event) => {
        if (
            event.key !== "ArrowLeft" &&
            event.key !== "ArrowRight" &&
            event.key !== "Home" &&
            event.key !== "End" &&
            event.key !== "Escape"
        ) {
            return;
        }

        event.preventDefault();

        if (event.key === "Escape") {
            setActiveIndex(null);
            return;
        }

        if (event.key === "Home") {
            setActiveIndex(0);
            return;
        }

        if (event.key === "End") {
            setActiveIndex(data.length - 1);
            return;
        }

        setActiveIndex((previous) => {
            if (previous === null) {
                return 0;
            }

            const direction =
                event.key === "ArrowRight"
                    ? 1
                    : -1;

            return Math.max(
                0,
                Math.min(
                    data.length - 1,
                    previous + direction
                )
            );
        });
    };

    return (
        <section className="sales-revenue-section">
            <div className="sales-revenue-header">
                <div className="sales-section-heading">
                    <div className="sales-section-icon">
                        <TrendingUp
                            size={20}
                            strokeWidth={1.8}
                        />
                    </div>

                    <div>
                        <h2>
                            Revenue &amp; Profit Trend
                        </h2>

                        <p>
                            Track sales revenue,
                            inventory costs, and
                            gross profit over time.
                        </p>
                    </div>
                </div>

                <span className="sales-chart-period">
                    {getGroupingLabel(
                        trend.grouping
                    )}
                </span>
            </div>

            {!hasTransactions ? (
                <div className="sales-chart-empty">
                    <div className="sales-empty-icon">
                        <ChartNoAxesCombined
                            size={30}
                            strokeWidth={1.5}
                        />
                    </div>

                    <h3>No sales activity</h3>

                    <p>
                        Revenue and profitability
                        trends will appear when
                        completed sales are recorded
                        within the selected period.
                    </p>
                </div>
            ) : (
                <>
                    <div className="sales-chart-legend">
                        {SERIES.map((series) => (
                            <button
                                key={series.key}
                                type="button"
                                className={`sales-chart-legend-item ${
                                    visibleSeries[
                                        series.key
                                    ]
                                        ? "active"
                                        : "inactive"
                                }`}
                                onClick={() =>
                                    toggleSeries(
                                        series.key
                                    )
                                }
                                aria-pressed={
                                    visibleSeries[
                                        series.key
                                    ]
                                }
                                title={`Toggle ${series.label}`}
                            >
                                <span
                                    className="sales-chart-legend-dot"
                                    style={{
                                        backgroundColor:
                                            series.color,
                                    }}
                                />

                                <span>
                                    {series.label}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="sales-chart-container">
                        <div className="sales-chart-scroll">
                            <svg
                                className="sales-revenue-chart"
                                viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                                width="100%"
                                role="group"
                                aria-label={`${getGroupingLabel(
                                    trend.grouping
                                )} chart. Use left and right arrow keys to inspect data points.`}
                                aria-describedby={`${chartId}-instructions`}
                                tabIndex={0}
                                onPointerMove={
                                    handlePointerMove
                                }
                                onPointerLeave={() =>
                                    setActiveIndex(null)
                                }
                                onKeyDown={
                                    handleKeyDown
                                }
                                onBlur={() =>
                                    setActiveIndex(null)
                                }
                            >
                                {scale.ticks.map(
                                    (tick) => (
                                        <g key={tick}>
                                            <line
                                                x1={
                                                    PADDING.left
                                                }
                                                x2={
                                                    CHART_WIDTH -
                                                    PADDING.right
                                                }
                                                y1={getY(tick)}
                                                y2={getY(tick)}
                                                className="sales-chart-grid-line"
                                            />

                                            <text
                                                x={
                                                    PADDING.left -
                                                    12
                                                }
                                                y={
                                                    getY(tick) +
                                                    4
                                                }
                                                textAnchor="end"
                                                className="sales-chart-axis-label"
                                            >
                                                {formatCompactCurrency(
                                                    tick
                                                )}
                                            </text>
                                        </g>
                                    )
                                )}

                                <line
                                    x1={PADDING.left}
                                    x2={
                                        CHART_WIDTH -
                                        PADDING.right
                                    }
                                    y1={zeroY}
                                    y2={zeroY}
                                    className="sales-chart-baseline"
                                />

                                {data.map(
                                    (point, index) => {
                                        const showLabel =
                                            index %
                                                labelInterval ===
                                                0 ||
                                            index ===
                                                data.length -
                                                    1;

                                        if (!showLabel) {
                                            return null;
                                        }

                                        return (
                                            <text
                                                key={
                                                    point.key ??
                                                    index
                                                }
                                                x={getX(
                                                    index
                                                )}
                                                y={
                                                    CHART_HEIGHT -
                                                    15
                                                }
                                                textAnchor="middle"
                                                className="sales-chart-axis-label"
                                            >
                                                {point.label}
                                            </text>
                                        );
                                    }
                                )}

                                {SERIES.filter(
                                    (series) =>
                                        visibleSeries[
                                            series.key
                                        ]
                                ).map((series) => (
                                    <g key={series.key}>
                                        <path
                                            d={buildLinePath(
                                                data,
                                                series.key,
                                                getX,
                                                getY
                                            )}
                                            fill="none"
                                            stroke={
                                                series.color
                                            }
                                            strokeWidth={2.5}
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            vectorEffect="non-scaling-stroke"
                                        />

                                        {data.map(
                                            (
                                                point,
                                                index
                                            ) => {
                                                const value =
                                                    toNumber(
                                                        point[
                                                            series.key
                                                        ]
                                                    );

                                                if (
                                                    value ===
                                                    null
                                                ) {
                                                    return null;
                                                }

                                                if (
                                                    data.length >
                                                        31 &&
                                                    activeIndex !==
                                                        index
                                                ) {
                                                    return null;
                                                }

                                                return (
                                                    <circle
                                                        key={`${series.key}-${index}`}
                                                        cx={getX(
                                                            index
                                                        )}
                                                        cy={getY(
                                                            value
                                                        )}
                                                        r={
                                                            activeIndex ===
                                                            index
                                                                ? 5
                                                                : 3
                                                        }
                                                        fill={
                                                            series.color
                                                        }
                                                        stroke="#ffffff"
                                                        strokeWidth={1.5}
                                                    />
                                                );
                                            }
                                        )}
                                    </g>
                                ))}

                                {selectedPoint && (
                                    <line
                                        x1={getX(
                                            activeIndex
                                        )}
                                        x2={getX(
                                            activeIndex
                                        )}
                                        y1={PADDING.top}
                                        y2={
                                            CHART_HEIGHT -
                                            PADDING.bottom
                                        }
                                        className="sales-chart-hover-line"
                                        pointerEvents="none"
                                    />
                                )}
                            </svg>
                        </div>

                        {selectedPoint && (
                            <div
                                className="sales-chart-tooltip"
                                aria-live="polite"
                            >
                                <strong className="sales-chart-tooltip-title">
                                    {
                                        selectedPoint.label
                                    }
                                </strong>

                                {SERIES.filter(
                                    (series) =>
                                        visibleSeries[
                                            series.key
                                        ]
                                ).map((series) => (
                                    <div
                                        key={series.key}
                                        className="sales-chart-tooltip-row"
                                    >
                                        <span className="sales-chart-tooltip-label">
                                            <span
                                                className="sales-chart-legend-dot"
                                                style={{
                                                    backgroundColor:
                                                        series.color,
                                                }}
                                            />

                                            {series.label}
                                        </span>

                                        <strong>
                                            {formatCurrency(
                                                selectedPoint[
                                                    series.key
                                                ]
                                            )}
                                        </strong>
                                    </div>
                                ))}

                                <div className="sales-chart-tooltip-divider" />

                                <div className="sales-chart-tooltip-row">
                                    <span>
                                        Transactions
                                    </span>

                                    <strong>
                                        {formatNumber(
                                            selectedPoint.transactions
                                        )}
                                    </strong>
                                </div>

                                <div className="sales-chart-tooltip-row">
                                    <span>
                                        Items Sold
                                    </span>

                                    <strong>
                                        {formatNumber(
                                            selectedPoint.itemsSold
                                        )}
                                    </strong>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="sales-chart-footer">
                        <span
                            id={`${chartId}-instructions`}
                            className="sales-chart-hint"
                        >
                            Hover over the chart or use
                            the arrow keys to view
                            detailed financial values.
                        </span>

                        <span className="sales-chart-timezone">
                            Philippine Time (UTC+8)
                        </span>
                    </div>

                    {hasIncompleteCost && (
                        <div className="sales-chart-warning">
                            <Info
                                size={16}
                                strokeWidth={1.8}
                            />

                            <span>
                                Some transactions have
                                incomplete costing
                                information. Affected
                                cost and profit values
                                are unavailable.
                            </span>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}