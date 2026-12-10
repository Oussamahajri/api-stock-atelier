import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    AlertTriangle,
    ArrowUpRight,
    CalendarClock,
    CheckCircle2,
    PackageOpen,
    Plus,
    Tags,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatDate, isDueSoon, isOverdue } from '../lib/format';
import type { Loan, Paginated, Tag } from '../lib/types';
import {
    ErrorBanner,
    LoadingState,
    StatusBadge,
    TagPill,
} from '../components/ui';

async function fetchAllLoans(): Promise<Loan[]> {
    const first = await api.get<Paginated<Loan>>('/loans?per_page=100');

    if (first.meta.last_page <= 1) {
        return first.data;
    }

    const remainingPages = Array.from(
        { length: first.meta.last_page - 1 },
        (_, index) => index + 2,
    );
    const remaining = await Promise.all(
        remainingPages.map((page) =>
            api.get<Paginated<Loan>>(`/loans?per_page=100&page=${page}`),
        ),
    );

    return [...first.data, ...remaining.flatMap((response) => response.data)];
}

export function DashboardPage() {
    const [loans, setLoans] = useState<Loan[]>([]);
    const [tags, setTags] = useState<Tag[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const [loanData, tagData] = await Promise.all([
                fetchAllLoans(),
                api.get<{ data: Tag[] }>('/tags'),
            ]);
            setLoans(loanData);
            setTags(tagData.data);
        } catch (caught) {
            setError(
                caught instanceof Error ? caught.message : 'Unable to load dashboard data.',
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const stats = useMemo(() => {
        const active = loans.filter((loan) => !loan.is_returned);

        return {
            total: loans.length,
            active: active.length,
            returned: loans.length - active.length,
            overdue: loans.filter(isOverdue).length,
            dueSoon: loans.filter(isDueSoon).length,
            units: active.reduce((sum, loan) => sum + loan.quantity, 0),
        };
    }, [loans]);

    const tagUsage = useMemo(() => {
        const counts = tags.map((tag) => ({
            ...tag,
            count: loans.filter((loan) => loan.tags.some((loanTag) => loanTag.id === tag.id))
                .length,
        }));
        const max = Math.max(1, ...counts.map((entry) => entry.count));

        return counts
            .sort((left, right) => right.count - left.count)
            .slice(0, 6)
            .map((entry) => ({ ...entry, width: Math.round((entry.count / max) * 100) }));
    }, [loans, tags]);

    if (loading) {
        return <LoadingState label="Building your dashboard…" />;
    }

    if (error) {
        return <ErrorBanner message={error} onRetry={() => void load()} />;
    }

    const cards = [
        {
            label: 'Total loans',
            value: stats.total,
            hint: 'All your recorded loans',
            icon: PackageOpen,
            tone: 'bg-indigo-50 text-indigo-600',
        },
        {
            label: 'Active loans',
            value: stats.active,
            hint: `${stats.units} units currently out`,
            icon: ArrowUpRight,
            tone: 'bg-amber-50 text-amber-600',
        },
        {
            label: 'Returned',
            value: stats.returned,
            hint: 'Completed and archived',
            icon: CheckCircle2,
            tone: 'bg-emerald-50 text-emerald-600',
        },
        {
            label: 'Overdue',
            value: stats.overdue,
            hint: 'Past the due date',
            icon: AlertTriangle,
            tone: 'bg-rose-50 text-rose-600',
        },
        {
            label: 'Due soon',
            value: stats.dueSoon,
            hint: 'Within the next 7 days',
            icon: CalendarClock,
            tone: 'bg-sky-50 text-sky-600',
        },
        {
            label: 'Tags',
            value: tags.length,
            hint: 'Available categories',
            icon: Tags,
            tone: 'bg-violet-50 text-violet-600',
        },
    ];

    return (
        <div className="space-y-6">
            <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-7 text-white shadow-xl shadow-slate-900/10 sm:p-9">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
                            Workspace overview
                        </p>
                        <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                            Everything you need, in one place.
                        </h2>
                        <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
                            Review active equipment, spot overdue items early, and keep
                            your inventory moving. All figures come directly from the
                            live API.
                        </p>
                    </div>
                    <Link
                        to="/loans/new"
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-lg transition hover:bg-slate-100"
                    >
                        <Plus className="h-4 w-4" />
                        New loan
                    </Link>
                </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {cards.map(({ label, value, hint, icon: Icon, tone }) => (
                    <div
                        key={label}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                    >
                        <div className="flex items-start justify-between">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    {label}
                                </p>
                                <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">
                                    {value}
                                </p>
                            </div>
                            <div className={`rounded-xl p-3 ${tone}`}>
                                <Icon className="h-5 w-5" />
                            </div>
                        </div>
                        <p className="mt-3 text-xs text-slate-500">{hint}</p>
                    </div>
                ))}
            </section>

            <div className="grid gap-6 xl:grid-cols-3">
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
                    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                        <div>
                            <h3 className="font-semibold text-slate-900">Recent loans</h3>
                            <p className="mt-0.5 text-xs text-slate-500">
                                The latest six records from the API
                            </p>
                        </div>
                        <Link
                            to="/loans"
                            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                            View all
                        </Link>
                    </div>
                    {loans.length === 0 ? (
                        <div className="px-5 py-12 text-center text-sm text-slate-500">
                            No loans yet. Create your first one to see it here.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {loans.slice(0, 6).map((loan) => (
                                <Link
                                    key={loan.id}
                                    to={`/loans/${loan.id}`}
                                    className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-slate-900">
                                            {loan.item_name}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {loan.serial_code} · {formatDate(loan.due_date)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="hidden flex-wrap gap-1 sm:flex">
                                            {loan.tags.slice(0, 2).map((tag) => (
                                                <TagPill key={tag.id} tag={tag} />
                                            ))}
                                        </div>
                                        <StatusBadge isReturned={loan.is_returned} />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="font-semibold text-slate-900">Tag usage</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                        Live count across your loans
                    </p>
                    <div className="mt-5 space-y-4">
                        {tagUsage.length === 0 ? (
                            <p className="text-sm text-slate-500">No tags available yet.</p>
                        ) : (
                            tagUsage.map((tag) => (
                                <div key={tag.id}>
                                    <div className="mb-1.5 flex items-center justify-between text-xs">
                                        <span className="font-medium text-slate-700">
                                            {tag.name}
                                        </span>
                                        <span className="text-slate-500">{tag.count}</span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-400"
                                            style={{ width: `${tag.width}%` }}
                                        />
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                    <Link
                        to="/tags"
                        className="mt-6 inline-flex text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                        Manage tags
                    </Link>
                </section>
            </div>
        </div>
    );
}
