import type { Loan } from './types';

type LoanDates = Pick<Loan, 'due_date' | 'is_returned'>;

export function todayString(): string {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${now.getFullYear()}-${month}-${day}`;
}

export function formatDate(value: string | null): string {
    if (!value) {
        return '—';
    }

    const [year, month, day] = value.split('-').map(Number);

    if (!year || !month || !day) {
        return value;
    }

    return new Date(year, month - 1, day).toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

export function formatDateTime(value: string | null): string {
    if (!value) {
        return '—';
    }

    return new Date(value).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    });
}

export function isOverdue(loan: LoanDates): boolean {
    if (loan.is_returned || !loan.due_date) {
        return false;
    }

    return loan.due_date < todayString();
}

export function isDueSoon(loan: LoanDates): boolean {
    if (loan.is_returned || !loan.due_date) {
        return false;
    }

    const due = new Date(`${loan.due_date}T00:00:00`);
    const now = new Date(`${todayString()}T00:00:00`);
    const days = Math.round((due.getTime() - now.getTime()) / 86_400_000);

    return days >= 0 && days <= 7;
}

export function initials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}
