import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

import {
    X,
    CreditCard,
    Receipt,
    Wallet,
    Loader2,
    AlertCircle,
} from "lucide-react";

import {
    formatCurrency,
    formatDateTime,
    formatPaymentMethod,
} from "../Utils/formatters.js";

import {
    PAYMENT_STATUS_LABELS,
} from "../Utils/constants.js";

const ORDER_STATUS_LABELS = {
    pending: "Pending",
    completed: "Completed",
    cancelled: "Cancelled",
    voided: "Voided",
};

function DetailField({ label, value }) {
    return (
        <div className="payments-detail-field">
            <span>{label}</span>
            <strong>{value ?? "—"}</strong>
        </div>
    );
}

function PaymentStatusBadge({ status }) {
    return (
        <span
            className={`payments-status-badge payments-status-${status ?? "unknown"}`}
        >
            {PAYMENT_STATUS_LABELS[status] ??
                status ??
                "Unknown"}
        </span>
    );
}

function OrderStatusBadge({ status }) {
    return (
        <span
            className={`payments-order-status-badge payments-order-status-${status ?? "unknown"}`}
        >
            {ORDER_STATUS_LABELS[status] ??
                status ??
                "Unknown"}
        </span>
    );
}

function formatOptionalCurrency(value) {
    return value == null
        ? "—"
        : formatCurrency(value);
}

function formatOptionalDate(value) {
    return value
        ? formatDateTime(value)
        : "—";
}

export default function ViewPaymentModal({
    isOpen = false,
    onClose,
    payment = null,
    isLoading = false,
    error = "",
}) {
    const modalRef = useRef(null);
    const closeRef = useRef(onClose);

    useEffect(() => {
        closeRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!isOpen) return;

        const previousOverflow =
            document.body.style.overflow;

        const previousFocus =
            document.activeElement;

        document.body.style.overflow = "hidden";

        modalRef.current?.focus();

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                closeRef.current?.();
                return;
            }

            if (event.key !== "Tab") return;

            const focusableElements =
                modalRef.current?.querySelectorAll(
                    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                );

            if (!focusableElements?.length) {
                event.preventDefault();
                return;
            }

            const firstElement =
                focusableElements[0];

            const lastElement =
                focusableElements[
                    focusableElements.length - 1
                ];

            const activeElement =
                document.activeElement;

            if (
                !modalRef.current?.contains(activeElement) ||
                activeElement === modalRef.current
            ) {
                event.preventDefault();

                if (event.shiftKey) {
                    lastElement.focus();
                } else {
                    firstElement.focus();
                }

                return;
            }

            if (
                event.shiftKey &&
                activeElement === firstElement
            ) {
                event.preventDefault();
                lastElement.focus();
            } else if (
                !event.shiftKey &&
                activeElement === lastElement
            ) {
                event.preventDefault();
                firstElement.focus();
            }
        };

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            document.body.style.overflow =
                previousOverflow;

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );

            if (previousFocus instanceof HTMLElement) {
                previousFocus.focus();
            }
        };
    }, [isOpen]);

    if (!isOpen || typeof document === "undefined") {
        return null;
    }

    const order = payment?.order ?? null;

    return createPortal(
        <div
            className="payments-modal-overlay"
            onClick={(event) => {
                if (event.target === event.currentTarget) {
                    onClose?.();
                }
            }}
        >
            <div
                ref={modalRef}
                className="payments-details-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="payments-modal-title"
                tabIndex={-1}
            >
                <div className="payments-modal-header">
                    <div className="payments-modal-heading">
                        <div className="payments-modal-heading-icon">
                            <CreditCard
                                size={22}
                                strokeWidth={1.8}
                                aria-hidden="true"
                            />
                        </div>

                        <div>
                            <h2 id="payments-modal-title">
                                Payment Details
                            </h2>

                            <p>
                                Review payment and associated
                                order information.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="payments-modal-close"
                        onClick={onClose}
                        aria-label="Close payment details"
                        title="Close"
                    >
                        <X size={20} strokeWidth={1.8} />
                    </button>
                </div>

                <div
                    className="payments-modal-body"
                    aria-busy={isLoading}
                >
                    {isLoading ? (
                        <div
                            className="payments-modal-state"
                            role="status"
                        >
                            <Loader2
                                size={32}
                                strokeWidth={1.8}
                                className="payments-modal-spinner"
                            />

                            <h3>Loading payment details</h3>

                            <p>
                                Please wait while the payment
                                information is being retrieved.
                            </p>
                        </div>
                    ) : error ? (
                        <div
                            className="payments-modal-state payments-modal-error"
                            role="alert"
                        >
                            <AlertCircle
                                size={32}
                                strokeWidth={1.8}
                            />

                            <h3>Unable to load payment</h3>

                            <p>{error}</p>
                        </div>
                    ) : !payment ? (
                        <div className="payments-modal-state">
                            <CreditCard
                                size={32}
                                strokeWidth={1.8}
                            />

                            <h3>No payment information</h3>

                            <p>
                                Payment details are unavailable.
                            </p>
                        </div>
                    ) : (
                        <>
                            <section className="payments-modal-section">
                                <div className="payments-modal-section-title">
                                    <CreditCard
                                        size={18}
                                        strokeWidth={1.8}
                                    />

                                    <h3>Payment Information</h3>
                                </div>

                                <div className="payments-detail-grid">
                                    <DetailField
                                        label="Payment ID"
                                        value={payment.id}
                                    />

                                    <DetailField
                                        label="Payment Status"
                                        value={
                                            <PaymentStatusBadge
                                                status={payment.status}
                                            />
                                        }
                                    />

                                    <DetailField
                                        label="Payment Method"
                                        value={
                                            payment.payment_method
                                                ? formatPaymentMethod(
                                                      payment.payment_method
                                                  )
                                                : "—"
                                        }
                                    />

                                    <DetailField
                                        label="Received By"
                                        value={payment.received_by}
                                    />

                                    <DetailField
                                        label="Reference Number"
                                        value={
                                            payment.reference_number ||
                                            "—"
                                        }
                                    />

                                    <DetailField
                                        label="Paid At"
                                        value={formatOptionalDate(
                                            payment.paid_at
                                        )}
                                    />

                                    <DetailField
                                        label="Recorded At"
                                        value={formatOptionalDate(
                                            payment.created_at
                                        )}
                                    />

                                    <DetailField
                                        label="Last Updated"
                                        value={formatOptionalDate(
                                            payment.updated_at
                                        )}
                                    />
                                </div>
                            </section>

                            <section className="payments-modal-section">
                                <div className="payments-modal-section-title">
                                    <Wallet
                                        size={18}
                                        strokeWidth={1.8}
                                    />

                                    <h3>Payment Breakdown</h3>
                                </div>

                                <div className="payments-breakdown">
                                    <div className="payments-breakdown-row">
                                        <span>Amount Received</span>

                                        <strong>
                                            {formatOptionalCurrency(
                                                payment.amount_received
                                            )}
                                        </strong>
                                    </div>

                                    <div className="payments-breakdown-row">
                                        <span>Change Returned</span>

                                        <strong>
                                            {formatOptionalCurrency(
                                                payment.change_amount
                                            )}
                                        </strong>
                                    </div>

                                    <div className="payments-breakdown-total">
                                        <span>Payment Amount</span>

                                        <strong>
                                            {formatOptionalCurrency(
                                                payment.amount
                                            )}
                                        </strong>
                                    </div>
                                </div>

                                {payment.status !== "paid" && (
                                    <p className="payments-breakdown-note">
                                        This payment is not currently
                                        marked as paid and is excluded
                                        from Total Collected.
                                    </p>
                                )}
                            </section>

                            <section className="payments-modal-section">
                                <div className="payments-modal-section-title">
                                    <Receipt
                                        size={18}
                                        strokeWidth={1.8}
                                    />

                                    <h3>Associated Order</h3>
                                </div>

                                {order ? (
                                    <>
                                        <div className="payments-detail-grid">
                                            <DetailField
                                                label="Order Number"
                                                value={
                                                    order.transaction_number
                                                }
                                            />

                                            <DetailField
                                                label="Order Status"
                                                value={
                                                    <OrderStatusBadge
                                                        status={
                                                            order.status
                                                        }
                                                    />
                                                }
                                            />

                                            <DetailField
                                                label="Order Created"
                                                value={formatOptionalDate(
                                                    order.created_at
                                                )}
                                            />

                                            <DetailField
                                                label="Order Completed"
                                                value={formatOptionalDate(
                                                    order.completed_at
                                                )}
                                            />
                                        </div>

                                        <div className="payments-order-breakdown">
                                            <div className="payments-breakdown-row">
                                                <span>Subtotal</span>

                                                <strong>
                                                    {formatOptionalCurrency(
                                                        order.subtotal
                                                    )}
                                                </strong>
                                            </div>

                                            <div className="payments-breakdown-row">
                                                <span>Discount</span>

                                                <strong>
                                                    {formatOptionalCurrency(
                                                        order.discount_amount
                                                    )}
                                                </strong>
                                            </div>

                                            <div className="payments-order-total">
                                                <span>Order Total</span>

                                                <strong>
                                                    {formatOptionalCurrency(
                                                        order.total_amount
                                                    )}
                                                </strong>
                                            </div>
                                        </div>
                                    </>
                                ) : (
                                    <p className="payments-order-unavailable">
                                        Associated order information
                                        is unavailable.
                                    </p>
                                )}
                            </section>

                            {payment.notes?.trim() && (
                                <section className="payments-modal-section">
                                    <div className="payments-modal-section-title">
                                        <h3>Payment Notes</h3>
                                    </div>

                                    <div className="payments-detail-notes">
                                        {payment.notes}
                                    </div>
                                </section>
                            )}
                        </>
                    )}
                </div>

                <div className="payments-modal-footer">
                    <button
                        type="button"
                        className="payments-modal-close-button"
                        onClick={onClose}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}