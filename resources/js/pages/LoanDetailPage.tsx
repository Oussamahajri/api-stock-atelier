import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    Boxes,
    CalendarDays,
    Hash,
    Pencil,
    RotateCcw,
    Trash2,
    UserRound,
} from 'lucide-react';
import { api, ApiError, unwrap } from '../lib/api';
import { formatDate, formatDateTime, isDueSoon, isOverdue } from '../lib/format';
import type { Loan } from '../lib/types';
import { useToast } from '../context/ToastContext';
import {
    BorrowingStatusBadge,
    ErrorBanner,
    LoadingState,
    TagPill,
} from '../components/ui';

export function LoanDetailPage() {
    const { id } = useParams<{ id: string }>();
    const loanId = id ?? '';
    const navigate = useNavigate();
    const { showToast } = useToast();

    const [loan, setLoan] = useState<Loan | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            setLoan(unwrap(await api.get<{ data: Loan }>(`/loans/${loanId}`)));
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'Unable to load this loan.');
        } finally {
            setLoading(false);
        }
    }, [loanId]);

    useEffect(() => {
        void load();
    }, [load]);

    const markReturned = async () => {
        if (!loan) {
            return;
        }

        setBusy(true);

        try {
            setLoan(unwrap(await api.patch<{ data: Loan }>(`/loans/${loan.id}/return`)));
            showToast('Loan marked as returned.');
        } catch (caught) {
            const message =
                caught instanceof ApiError ? caught.message : 'Unable to update this loan.';
            showToast(message, 'error');
        } finally {
            setBusy(false);
        }
    };

    const removeLoan = async () => {
        if (!loan || !window.confirm(`Delete “${loan.item_name}”? This cannot be undone.`)) {
            return;
        }

        setBusy(true);

        try {
            await api.delete(`/loans/${loan.id}`);
            showToast('Loan deleted.');
            navigate('/loans');
        } catch (caught) {
            const message =
                caught instanceof ApiError ? caught.message : 'Unable to delete this loan.';
            showToast(message, 'error');
            setBusy(false);
        }
    };

    if (loading) {
        return <LoadingState label="Loading loan details…" />;
    }

    if (error || !loan) {
        return (
            <div className="space-y-4">
                <ErrorBanner message={error || 'Loan not found.'} onRetry={() => void load()} />
                <Link
                    to="/loans"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to loans
                </Link>
            </div>
        );
    }

    const details = [
        {
            label: 'Serial code',
            value: loan.serial_code ?? loan.material?.serial_code ?? '—',
            icon: Hash,
        },
        { label: 'Quantity', value: String(loan.quantity), icon: Boxes },
        { label: 'Requested', value: formatDateTime(loan.created_at), icon: CalendarDays },
        {
            label: 'Borrowed',
            value: formatDateTime(loan.borrowed_at ?? loan.approved_at),
            icon: CalendarDays,
        },
        { label: 'Due date', value: formatDate(loan.due_date), icon: CalendarDays },
        {
            label: 'Owner',
            value: `${loan.user.name} · Class ${loan.user.class ?? '—'}`,
            icon: UserRound,
        },
    ];

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                    <Link
                        to="/loans"
                        className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 transition hover:bg-slate-50"
                        aria-label="Back to loans"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <div>
                        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                            {loan.material?.name ?? loan.item_name}
                        </h2>
                        <p className="mt-1 flex items-center gap-2 text-sm text-slate-500">
                            {loan.material ? 'Material request' : 'Manual loan'} · Record #{loan.id}
                        </p>
                    </div>
                </div>
                <BorrowingStatusBadge status={loan.status} />
            </div>

            {loan.status === 'pending' && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
                    Waiting for admin approval. Stock is unchanged until this request is approved.
                </div>
            )}
            {loan.status === 'rejected' && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                    This request was rejected. No stock was deducted.
                </div>
            )}

            {!loan.is_returned && loan.due_date && isOverdue(loan) && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                    This loan is overdue. Please follow up with the owner.
                </div>
            )}
            {!loan.is_returned && loan.due_date && isDueSoon(loan) && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
                    This loan is due within the next 7 days.
                </div>
            )}

            <div className="grid gap-5 sm:grid-cols-2">
                {details.map(({ label, value, icon: Icon }) => (
                    <div
                        key={label}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                            <Icon className="h-4 w-4" />
                            {label}
                        </div>
                        <p className="mt-3 break-all text-lg font-semibold text-slate-900">
                            {value}
                        </p>
                    </div>
                ))}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="font-semibold text-slate-900">Tags</h3>
                <div className="mt-4 flex flex-wrap gap-2">
                    {loan.tags.length === 0 ? (
                        <p className="text-sm text-slate-500">No tags assigned.</p>
                    ) : (
                        loan.tags.map((tag) => <TagPill key={tag.id} tag={tag} />)
                    )}
                </div>
            </div>

            {!loan.material && (
                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:justify-end">
                    <Link
                        to={`/loans/${loan.id}/edit`}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        <Pencil className="h-4 w-4" />
                        Edit
                    </Link>
                    {!loan.is_returned && (
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => void markReturned()}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 disabled:opacity-60"
                        >
                            <RotateCcw className="h-4 w-4" />
                            Mark as returned
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => void removeLoan()}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-200 transition hover:bg-rose-700 disabled:opacity-60"
                    >
                        <Trash2 className="h-4 w-4" />
                        Delete
                    </button>
                </div>
            )}
        </div>
    );
}
