import React from "react";

import {
    Wallet,
    Receipt,
    CheckCircle2,
    Clock3,
    RotateCcw,
    Ban,
} from "lucide-react";

import SummaryCard from "./SummaryCard.jsx";

import {
    formatCurrency,
    formatNumber,
} from "../Utils/formatters.js";

export default function SummaryCards({ summary = {} }) {
    const cards = [
        {
            label: "Total Collected",
            value: formatCurrency(summary.totalCollected ?? 0),
            icon: Wallet,
            color: "collected",
        },
        {
            label: "Total Payments",
            value: formatNumber(summary.totalPayments ?? 0),
            icon: Receipt,
            color: "total",
        },
        {
            label: "Paid Payments",
            value: formatNumber(summary.paidPayments ?? 0),
            icon: CheckCircle2,
            color: "paid",
        },
        {
            label: "Pending Payments",
            value: formatNumber(summary.pendingPayments ?? 0),
            icon: Clock3,
            color: "pending",
        },
        {
            label: "Refunded Payments",
            value: formatNumber(summary.refundedPayments ?? 0),
            icon: RotateCcw,
            color: "refunded",
        },
        {
            label: "Voided Payments",
            value: formatNumber(summary.voidedPayments ?? 0),
            icon: Ban,
            color: "voided",
        },
    ];

    return (
        <div className="payments-summary-grid">
            {cards.map((card) => (
                <SummaryCard
                    key={card.label}
                    {...card}
                />
            ))}
        </div>
    );
}