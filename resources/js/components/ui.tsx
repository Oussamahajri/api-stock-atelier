import type { ReactNode } from 'react';
import {
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    Inbox,
    LoaderCircle,
} from 'lucide-react';
import type { BorrowingStatus, PaginationMeta, Tag } from '../lib/types';

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
    return <LoaderCircle className={`animate-spin ${className}`} />;
}

export function LoadingState({ label = 'Loading data…' }: { label?: string }) {
    return (
        <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-slate-500">
            <Spinner className="h-8 w-8 text-indigo-600" />
            <p className="text-sm font-medium">{label}</p>
        </div>
    );
}

export function ErrorBanner({
    message,
    onRetry,
}: {
    message: string;
    onRetry?: () => void;
}) {
    return (
        <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-center gap-2 font-medium">
                <AlertCircle className="h-5 w-5 shrink-0" />
                {message}
            </span>
            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="self-start rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                >
                    Try again
                </button>
            )}
        </div>
    );
}

export function EmptyState({
    title,
    description,
    action,
}: {
    title: string;
    description: string;
    action?: ReactNode;
}) {
    return (
        <div className="flex min-h-56 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
            <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
                <Inbox className="h-8 w-8" />
            </div>
            <div>
                <h3 className="font-semibold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm text-slate-500">{description}</p>
            </div>
            {action}
        </div>
    );
}

export function StatusBadge({ isReturned }: { isReturned: boolean }) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                isReturned
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
            }`}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full ${isReturned ? 'bg-emerald-500' : 'bg-amber-500'}`}
            />
            {isReturned ? 'Returned' : 'On loan'}
        </span>
    );
}

const borrowingStatusStyles: Record<BorrowingStatus, string> = {
    pending: 'bg-amber-50 text-amber-700 ring-amber-200',
    approved: 'bg-sky-50 text-sky-700 ring-sky-200',
    borrowed: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    returned: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
};

const borrowingStatusLabels: Record<BorrowingStatus, string> = {
    pending: 'Pending',
    approved: 'Approved',
    borrowed: 'Borrowed',
    returned: 'Returned',
    rejected: 'Rejected',
};

export function BorrowingStatusBadge({ status }: { status: BorrowingStatus }) {
    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${borrowingStatusStyles[status]}`}
        >
            {borrowingStatusLabels[status]}
        </span>
    );
}

export function TagPill({ tag }: { tag: Tag }) {
    return (
        <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 ring-1 ring-indigo-100">
            {tag.name}
        </span>
    );
}

export function FieldError({ message }: { message?: string }) {
    if (!message) {
        return null;
    }

    return <p className="mt-1.5 text-xs font-medium text-rose-600">{message}</p>;
}

export function Pagination({
    meta,
    onChange,
}: {
    meta: PaginationMeta;
    onChange: (page: number) => void;
}) {
    if (meta.last_page <= 1) {
        return (
            <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                {meta.total === 0
                    ? 'No results'
                    : `Showing ${meta.from ?? 0}–${meta.to ?? 0} of ${meta.total}`}
            </div>
        );
    }

    const start = Math.max(1, meta.current_page - 2);
    const end = Math.min(meta.last_page, start + 4);
    const pages: number[] = [];

    for (let page = start; page <= end; page += 1) {
        pages.push(page);
    }

    return (
        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
                Showing {meta.from ?? 0}–{meta.to ?? 0} of {meta.total}
            </p>
            <div className="flex items-center gap-1">
                <button
                    type="button"
                    disabled={meta.current_page <= 1}
                    onClick={() => onChange(meta.current_page - 1)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Previous page"
                >
                    <ChevronLeft className="h-4 w-4" />
                </button>
                {pages.map((page) => (
                    <button
                        key={page}
                        type="button"
                        onClick={() => onChange(page)}
                        className={`min-w-9 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                            page === meta.current_page
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        {page}
                    </button>
                ))}
                <button
                    type="button"
                    disabled={meta.current_page >= meta.last_page}
                    onClick={() => onChange(meta.current_page + 1)}
                    className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Next page"
                >
                    <ChevronRight className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
