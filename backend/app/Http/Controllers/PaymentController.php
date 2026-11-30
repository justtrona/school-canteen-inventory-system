<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PaymentController extends Controller
{
    public function index(Request $request): Response
    {
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => [
                'nullable',
                'string',
                'in:all,pending,paid,refunded,voided',
            ],
            'payment_method' => [
                'nullable',
                'string',
                'max:30',
            ],
            'date_from' => [
                'nullable',
                'date_format:Y-m-d',
            ],
            'date_to' => [
                'nullable',
                'date_format:Y-m-d',
            ],
        ]);

        $search = trim($validated['search'] ?? '');
        $status = $validated['status'] ?? 'all';
        $paymentMethod = $validated['payment_method'] ?? 'all';
        $dateFrom = $validated['date_from'] ?? null;
        $dateTo = $validated['date_to'] ?? null;

        if (
            $dateFrom !== null &&
            $dateTo !== null &&
            $dateFrom > $dateTo
        ) {
            throw ValidationException::withMessages([
                'date_to' =>
                    'The ending date must not be earlier than the starting date.',
            ]);
        }

        $paymentMethods = Payment::query()
            ->whereNotNull('payment_method')
            ->where('payment_method', '!=', '')
            ->distinct()
            ->orderBy('payment_method')
            ->pluck('payment_method')
            ->values();

        if (
            $paymentMethod !== 'all' &&
            !$paymentMethods->containsStrict($paymentMethod)
        ) {
            throw ValidationException::withMessages([
                'payment_method' =>
                    'The selected payment method is invalid.',
            ]);
        }

        $paymentStatistics = Payment::query()
            ->selectRaw('
                status,
                COUNT(*) as total,
                COALESCE(SUM(amount), 0) as total_amount
            ')
            ->groupBy('status')
            ->get()
            ->keyBy('status');

        $paidPayments = (int) (
            $paymentStatistics->get('paid')?->total ?? 0
        );

        $pendingPayments = (int) (
            $paymentStatistics->get('pending')?->total ?? 0
        );

        $refundedPayments = (int) (
            $paymentStatistics->get('refunded')?->total ?? 0
        );

        $voidedPayments = (int) (
            $paymentStatistics->get('voided')?->total ?? 0
        );

        $summary = [
            'totalPayments' => (int) $paymentStatistics->sum('total'),

            'totalCollected' =>
                $paymentStatistics->get('paid')?->total_amount
                ?? '0.00',

            'paidPayments' => $paidPayments,

            'pendingPayments' => $pendingPayments,

            'refundedPayments' => $refundedPayments,

            'voidedPayments' => $voidedPayments,

            'reversedPayments' =>
                $refundedPayments + $voidedPayments,

            'pendingAmount' =>
                $paymentStatistics->get('pending')?->total_amount
                ?? '0.00',

            'refundedAmount' =>
                $paymentStatistics->get('refunded')?->total_amount
                ?? '0.00',

            'voidedAmount' =>
                $paymentStatistics->get('voided')?->total_amount
                ?? '0.00',
        ];

        $payments = Payment::query()
            ->with([
                'order:id,transaction_number,status',
                'receivedBy:id,name',
            ])
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($searchQuery) use ($search) {
                    $searchQuery
                        ->where(
                            'reference_number',
                            'like',
                            '%' . $search . '%'
                        )
                        ->orWhereHas(
                            'order',
                            function ($orderQuery) use ($search) {
                                $orderQuery->where(
                                    'transaction_number',
                                    'like',
                                    '%' . $search . '%'
                                );
                            }
                        )
                        ->orWhereHas(
                            'receivedBy',
                            function ($userQuery) use ($search) {
                                $userQuery->where(
                                    'name',
                                    'like',
                                    '%' . $search . '%'
                                );
                            }
                        );
                });
            })
            ->when($status !== 'all', function ($query) use ($status) {
                $query->where('status', $status);
            })
            ->when(
                $paymentMethod !== 'all',
                function ($query) use ($paymentMethod) {
                    $query->where('payment_method', $paymentMethod);
                }
            )
            ->when(
                $dateFrom !== null,
                function ($query) use ($dateFrom) {
                    $query->where(function ($dateQuery) use ($dateFrom) {
                        $dateQuery
                            ->whereDate('paid_at', '>=', $dateFrom)
                            ->orWhere(function ($fallbackQuery) use ($dateFrom) {
                                $fallbackQuery
                                    ->whereNull('paid_at')
                                    ->whereDate(
                                        'created_at',
                                        '>=',
                                        $dateFrom
                                    );
                            });
                    });
                }
            )
            ->when(
                $dateTo !== null,
                function ($query) use ($dateTo) {
                    $query->where(function ($dateQuery) use ($dateTo) {
                        $dateQuery
                            ->whereDate('paid_at', '<=', $dateTo)
                            ->orWhere(function ($fallbackQuery) use ($dateTo) {
                                $fallbackQuery
                                    ->whereNull('paid_at')
                                    ->whereDate(
                                        'created_at',
                                        '<=',
                                        $dateTo
                                    );
                            });
                    });
                }
            )
            ->orderByRaw('COALESCE(paid_at, created_at) DESC')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString()
            ->through(function ($payment) {
                return [
                    'id' => $payment->id,

                    'order_id' => $payment->order_id,

                    'transaction_number' =>
                        $payment->order?->transaction_number ?? '—',

                    'order_status' =>
                        $payment->order?->status,

                    'received_by' =>
                        $payment->receivedBy?->name ?? '—',

                    'payment_method' =>
                        $payment->payment_method,

                    'amount' => $payment->amount,

                    'amount_received' =>
                        $payment->amount_received,

                    'change_amount' =>
                        $payment->change_amount,

                    'reference_number' =>
                        $payment->reference_number,

                    'status' => $payment->status,

                    'paid_at' =>
                        $payment->paid_at?->toIso8601String(),

                    'created_at' =>
                        $payment->created_at?->toIso8601String(),

                    'payment_date' =>
                        ($payment->paid_at ?? $payment->created_at)
                            ?->toIso8601String(),
                ];
            });

        return Inertia::render('Operations/Payments/Index', [
            'summary' => $summary,

            'payments' => $payments,

            'paymentMethods' => $paymentMethods,

            'filters' => [
                'search' => $search,
                'status' => $status,
                'payment_method' => $paymentMethod,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
            ],
        ]);
    }

    public function show(Payment $payment): JsonResponse
    {
        $payment->load([
            'order:id,transaction_number,status,subtotal,discount_amount,total_amount,created_at,completed_at',
            'receivedBy:id,name',
        ]);

        return response()->json([
            'payment' => [
                'id' => $payment->id,

                'order_id' => $payment->order_id,

                'transaction_number' =>
                    $payment->order?->transaction_number ?? '—',

                'order_status' =>
                    $payment->order?->status,

                'received_by' =>
                    $payment->receivedBy?->name ?? '—',

                'payment_method' =>
                    $payment->payment_method,

                'amount' => $payment->amount,

                'amount_received' =>
                    $payment->amount_received,

                'change_amount' =>
                    $payment->change_amount,

                'reference_number' =>
                    $payment->reference_number,

                'status' => $payment->status,

                'notes' => $payment->notes,

                'paid_at' =>
                    $payment->paid_at?->toIso8601String(),

                'created_at' =>
                    $payment->created_at?->toIso8601String(),

                'updated_at' =>
                    $payment->updated_at?->toIso8601String(),

                'payment_date' =>
                    ($payment->paid_at ?? $payment->created_at)
                        ?->toIso8601String(),

                'order' => $payment->order ? [
                    'id' => $payment->order->id,

                    'transaction_number' =>
                        $payment->order->transaction_number,

                    'status' => $payment->order->status,

                    'subtotal' => $payment->order->subtotal,

                    'discount_amount' =>
                        $payment->order->discount_amount,

                    'total_amount' =>
                        $payment->order->total_amount,

                    'created_at' =>
                        $payment->order->created_at?->toIso8601String(),

                    'completed_at' =>
                        $payment->order->completed_at?->toIso8601String(),
                ] : null,
            ],
        ]);
    }
}