import React, { useEffect, useRef, useState } from "react";
import { CreditCard, Eye } from "lucide-react";
import axios from "axios";

import PaymentSearch from "./PaymentSearch.jsx";
import PaymentFilters from "./PaymentFilters.jsx";
import PaymentPagination from "./PaymentPagination.jsx";
import ViewPaymentModal from "../Modals/ViewPaymentModal.jsx";

import {
    formatCurrency,
    formatDateTime,
    formatNumber,
    formatPaymentMethod,
} from "../Utils/formatters.js";

import {
    PAYMENT_STATUS_LABELS,
} from "../Utils/constants.js";

export default function PaymentsTable({
    payments = {},
    paymentMethods = [],
    filterControls,
}) {
    const records = payments?.data ?? [];
    const total = payments?.total ?? 0;

    const [selectedPayment, setSelectedPayment] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const requestRef = useRef(null);

    useEffect(() => {
        return () => {
            requestRef.current?.abort();
        };
    }, []);

    const handleViewPayment = async (payment) => {
        requestRef.current?.abort();

        const controller = new AbortController();
        requestRef.current = controller;

        setSelectedPayment(null);
        setError("");
        setIsLoading(true);
        setIsModalOpen(true);

        try {
            const response = await axios.get(
                `/payments/${payment.id}`,
                {
                    signal: controller.signal,
                }
            );

            if (controller.signal.aborted) return;

            if (!response.data?.payment) {
                throw new Error("Payment details are unavailable.");
            }

            setSelectedPayment(response.data.payment);
        } catch (requestError) {
            if (controller.signal.aborted) return;

            setError(
                requestError.response?.data?.message ??
                    "Unable to load payment details. Please try again."
            );
        } finally {
            if (!controller.signal.aborted) {
                setIsLoading(false);
            }
        }
    };

    const handleCloseModal = () => {
        requestRef.current?.abort();
        requestRef.current = null;

        setIsModalOpen(false);
        setSelectedPayment(null);
        setIsLoading(false);
        setError("");
    };

    return (
        <>
            <section className="payments-records-section">
                <div className="payments-records-header">
                    <div>
                        <h2>Payment Records</h2>

                        <p>
                            Review recorded payments and
                            monitor collection activity.
                        </p>
                    </div>

                    <span className="payments-record-count">
                        {formatNumber(total)}{" "}
                        {total === 1 ? "Payment" : "Payments"}
                    </span>
                </div>

                <div className="payments-toolbar">
                    <PaymentSearch
                        search={filterControls.search}
                        setSearch={filterControls.setSearch}
                        onSubmit={filterControls.handleSearch}
                        onClear={filterControls.clearSearch}
                    />

                    <PaymentFilters
                        status={filterControls.status}
                        paymentMethod={filterControls.paymentMethod}
                        paymentMethods={paymentMethods}
                        dateFrom={filterControls.dateFrom}
                        dateTo={filterControls.dateTo}
                        dateError={filterControls.dateError}
                        onStatusChange={
                            filterControls.handleStatusChange
                        }
                        onPaymentMethodChange={
                            filterControls.handlePaymentMethodChange
                        }
                        onDateFromChange={
                            filterControls.handleDateFromChange
                        }
                        onDateToChange={
                            filterControls.handleDateToChange
                        }
                        onApplyDates={
                            filterControls.handleApplyDateFilters
                        }
                        onClearDates={
                            filterControls.clearDateFilters
                        }
                        onClear={filterControls.clearFilters}
                        hasActiveFilters={
                            filterControls.hasActiveFilters
                        }
                        hasActiveDateFilters={
                            filterControls.hasActiveDateFilters
                        }
                        hasPendingDateChanges={
                            filterControls.hasPendingDateChanges
                        }
                    />
                </div>

                {records.length === 0 ? (
                    <div className="payments-empty-state">
                        <div className="payments-empty-icon">
                            <CreditCard
                                size={28}
                                strokeWidth={1.5}
                            />
                        </div>

                        <h3>
                            {filterControls.hasActiveFilters
                                ? "No matching payments"
                                : "No payments found"}
                        </h3>

                        <p>
                            {filterControls.hasActiveFilters
                                ? "No payments match your current filters."
                                : "Payment records will appear here once transactions are recorded."}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="payments-table-wrapper">
                            <table className="payments-table">
                                <thead>
                                    <tr>
                                        <th>Order Number</th>
                                        <th>Date &amp; Time</th>
                                        <th>Received By</th>
                                        <th>Payment Method</th>
                                        <th>Amount</th>
                                        <th>Amount Received</th>
                                        <th>Change</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {records.map((payment) => (
                                        <tr key={payment.id}>
                                            <td className="payments-order-number">
                                                {payment.transaction_number ??
                                                    "—"}
                                            </td>

                                            <td>
                                                {formatDateTime(
                                                    payment.payment_date ??
                                                        payment.paid_at ??
                                                        payment.created_at
                                                )}
                                            </td>

                                            <td>
                                                {payment.received_by ??
                                                    "—"}
                                            </td>

                                            <td className="payments-method">
                                                {payment.payment_method
                                                    ? formatPaymentMethod(
                                                          payment.payment_method
                                                      )
                                                    : "—"}
                                            </td>

                                            <td className="payments-amount">
                                                {formatCurrency(
                                                    payment.amount
                                                )}
                                            </td>

                                            <td className="payments-received-amount">
                                                {payment.amount_received != null
                                                    ? formatCurrency(
                                                          payment.amount_received
                                                      )
                                                    : "—"}
                                            </td>

                                            <td className="payments-change-amount">
                                                {payment.change_amount != null
                                                    ? formatCurrency(
                                                          payment.change_amount
                                                      )
                                                    : "—"}
                                            </td>

                                            <td>
                                                <span
                                                    className={`payments-status-badge payments-status-${payment.status ?? "unknown"}`}
                                                >
                                                    {PAYMENT_STATUS_LABELS[
                                                        payment.status
                                                    ] ??
                                                        payment.status ??
                                                        "Unknown"}
                                                </span>
                                            </td>

                                            <td className="payments-actions-cell">
                                                <button
                                                    type="button"
                                                    className="payments-view-button"
                                                    onClick={() =>
                                                        handleViewPayment(
                                                            payment
                                                        )
                                                    }
                                                    aria-label={`View payment details for ${payment.transaction_number ?? payment.id}`}
                                                    title="View payment details"
                                                >
                                                    <Eye
                                                        size={16}
                                                        strokeWidth={1.8}
                                                    />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <PaymentPagination payments={payments} />
                    </>
                )}
            </section>

            <ViewPaymentModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                payment={selectedPayment}
                isLoading={isLoading}
                error={error}
            />
        </>
    );
}