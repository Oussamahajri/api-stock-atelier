import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Boxes,
    Eye,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    ShieldCheck,
    Trash2,
} from 'lucide-react';
import { api, ApiError, unwrap } from '../lib/api';
import { formatDate, isDueSoon, isOverdue } from '../lib/format';
import type { BorrowingStatus, Loan, PaginationMeta, Paginated } from '../lib/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
    BorrowingStatusBadge,
    EmptyState,
    ErrorBanner,
    LoadingState,
    Pagination,
    TagPill,
} from '../components/ui';

const emptyMeta: PaginationMeta = {
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
    from: null,
    to: null,
};

type StatusFilter = 'all' | BorrowingStatus;

export function LoansPage() {
    const { user } = useAuth();
    const { showToast } = useToast();
    const isAdmin = user?.is_admin === true;
    const [loans, setLoans] = useState<Loan[]>([]);
    const [meta, setMeta] = useState<PaginationMeta>(emptyMeta);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState<StatusFilter>('all');
    const [perPage, setPerPage] = useState(15);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [busyId, setBusyId] = useState<number | null>(null);

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 300);

        return () => window.clearTimeout(timeout);
    }, [searchInput]);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const params = new URLSearchParams({
                per_page: String(perPage),
                page: String(page),
            });

            if (search) {
                params.set('search', search);
            }

            if (status !== 'all') {
                params.set('status', status);
            }

            const response = await api.get<Paginated<Loan>>(`/loans?${params.toString()}`);
            setLoans(response.data);
            setMeta(response.meta);
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'Unable to load loans.');
        } finally {
            setLoading(false);
        }
    }, [search, status, perPage, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const markReturned = async (loan: Loan) => {
        setBusyId(loan.id);

        try {
            const updated = unwrap(
                await api.patch<{ data: Loan }>(`/loans/${loan.id}/return`),
            );
            setLoans((current) =>
                current.map((item) => (item.id === updated.id ? updated : item)),
            );
            showToast(`${loan.item_name} marked as returned.`);
        } catch (caught) {
            const message =
                caught instanceof ApiError ? caught.message : 'Unable to update this loan.';
            showToast(message, 'error');
        } finally {
            setBusyId(null);
        }
    };

    const removeLoan = async (loan: Loan) => {
        if (!window.confirm(`Delete “${loan.item_name}”? This cannot be undone.`)) {
            return;
        }

        setBusyId(loan.id);

        try {
            await api.delete(`/loans/${loan.id}`);
            showToast('Loan deleted.');
            await load();
        } catch (caught) {
            const message =
                caught instanceof ApiError ? caught.message : 'Unable to delete this loan.';
            showToast(message, 'error');
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                        Loans
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        Search, filter, and follow your loans and material requests.
                    </p>
                </div>
                {isAdmin ? (
                    <Link
                        to="/admin"
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"
                    >
                        <ShieldCheck className="h-4 w-4" />
                        Admin control
                    </Link>
                ) : (
                    <div className="flex flex-wrap gap-3">
                        <Link
                            to="/materials"
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            <Boxes className="h-4 w-4" />
                            Browse materials
                        </Link>
                        <Link
                            to="/loans/new"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"
                        >
                            <Plus className="h-4 w-4" />
                            New loan
                        </Link>
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                    <input
                        type="search"
                        value={searchInput}
                        onChange={(event) => setSearchInput(event.target.value)}
                        placeholder="Search by item name or serial…"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                    />
                </div>
                <div className="flex flex-wrap gap-3">
                    <select
                        value={status}
                        onChange={(event) => {
                            setStatus(event.target.value as StatusFilter);
                            setPage(1);
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                        aria-label="Filter by status"
                    >
                        <option value="all">All statuses</option>
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="borrowed">Borrowed</option>
                        <option value="returned">Returned</option>
                        <option value="rejected">Rejected</option>
                    </select>
                    <select
                        value={perPage}
                        onChange={(event) => {
                            setPerPage(Number(event.target.value));
                            setPage(1);
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                        aria-label="Rows per page"
                    >
                        {[10, 15, 25, 50, 100].map((value) => (
                            <option key={value} value={value}>
                                {value} / page
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {error && <ErrorBanner message={error} onRetry={() => void load()} />}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {loading ? (
                    <LoadingState label="Loading loans…" />
                ) : loans.length === 0 ? (
                    <EmptyState
                        title="No loans found"
                        description="Try changing the filters, create a manual loan, or request a material."
                        action={
                            !isAdmin ? (
                                <Link
                                    to="/loans/new"
                                    className="mt-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
                                >
                                    Create loan
                                </Link>
                            ) : undefined
                        }
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[860px] text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3">Item / request</th>
                                        <th className="px-5 py-3">Serial code</th>
                                        <th className="px-5 py-3">Qty</th>
                                        <th className="px-5 py-3">Due date</th>
                                        <th className="px-5 py-3">Tags</th>
                                        <th className="px-5 py-3">Status</th>
                                        <th className="px-5 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {loans.map((loan) => (
                                        <tr key={loan.id} className="transition hover:bg-slate-50/80">
                                            <td className="px-5 py-4">
                                                <Link
                                                    to={`/loans/${loan.id}`}
                                                    className="font-semibold text-slate-900 hover:text-indigo-600"
                                                >
                                                    {loan.material?.name ?? loan.item_name}
                                                </Link>
                                                {loan.material && (
                                                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-indigo-600">
                                                        <Boxes className="h-3 w-3" />
                                                        Material request
                                                    </span>
                                                )}
                                                {!loan.is_returned &&
                                                    loan.due_date &&
                                                    isOverdue(loan) && (
                                                        <span className="mt-1 block text-xs font-medium text-rose-600">
                                                            Overdue
                                                        </span>
                                                    )}
                                                {!loan.is_returned &&
                                                    loan.due_date &&
                                                    isDueSoon(loan) && (
                                                        <span className="mt-1 block text-xs font-medium text-amber-600">
                                                            Due soon
                                                        </span>
                                                    )}
                                            </td>
                                            <td className="px-5 py-4 font-mono text-xs text-slate-600">
                                                {loan.serial_code ?? loan.material?.serial_code ?? '—'}
                                            </td>
                                            <td className="px-5 py-4 text-slate-700">
                                                {loan.quantity}
                                            </td>
                                            <td className="px-5 py-4 text-slate-600">
                                                {formatDate(loan.due_date)}
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex max-w-52 flex-wrap gap-1">
                                                    {loan.tags.length === 0 ? (
                                                        <span className="text-xs text-slate-400">
                                                            —
                                                        </span>
                                                    ) : (
                                                        loan.tags.slice(0, 3).map((tag) => (
                                                            <TagPill key={tag.id} tag={tag} />
                                                        ))
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-4">
                                                <BorrowingStatusBadge status={loan.status} />
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-1">
                                                    <Link
                                                        to={`/loans/${loan.id}`}
                                                        className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                                        title="View"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Link>
                                                    {!loan.material && (
                                                        <Link
                                                            to={`/loans/${loan.id}/edit`}
                                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                                            title="Edit"
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </Link>
                                                    )}
                                                    {!loan.material && !loan.is_returned && (
                                                        <button
                                                            type="button"
                                                            disabled={busyId === loan.id}
                                                            onClick={() => void markReturned(loan)}
                                                            className="rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 disabled:opacity-40"
                                                            title="Mark as returned"
                                                        >
                                                            <RotateCcw className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                    {!loan.material && (
                                                        <button
                                                            type="button"
                                                            disabled={busyId === loan.id}
                                                            onClick={() => void removeLoan(loan)}
                                                            className="rounded-lg p-2 text-rose-500 transition hover:bg-rose-50 disabled:opacity-40"
                                                            title="Delete"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination meta={meta} onChange={setPage} />
                    </>
                )}
            </div>
        </div>
    );
}
