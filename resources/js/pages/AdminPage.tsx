import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Boxes, Check, Pencil, RotateCcw, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { formatDateTime } from '../lib/format';
import type {
    BorrowingStatus,
    Loan,
    Material,
    Paginated,
    PaginationMeta,
    StockMovement,
    User,
} from '../lib/types';
import { useToast } from '../context/ToastContext';
import {
    BorrowingStatusBadge,
    EmptyState,
    ErrorBanner,
    LoadingState,
    Pagination,
} from '../components/ui';

const emptyMeta: PaginationMeta = {
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
    from: null,
    to: null,
};

interface NewMaterial {
    name: string;
    serial_code: string;
    stock: string;
}

interface Adjustment {
    direction: 'in' | 'out';
    quantity: string;
    reason: string;
}

const emptyAdjustment: Adjustment = {
    direction: 'in',
    quantity: '1',
    reason: '',
};

export function AdminPage() {
    const { showToast } = useToast();
    const [loans, setLoans] = useState<Loan[]>([]);
    const [loanMeta, setLoanMeta] = useState<PaginationMeta>(emptyMeta);
    const [loanPage, setLoanPage] = useState(1);
    const [status, setStatus] = useState<'all' | BorrowingStatus>('all');
    const [materials, setMaterials] = useState<Material[]>([]);
    const [materialMeta, setMaterialMeta] = useState<PaginationMeta>(emptyMeta);
    const [materialPage, setMaterialPage] = useState(1);
    const [movements, setMovements] = useState<StockMovement[]>([]);
    const [movementMeta, setMovementMeta] = useState<PaginationMeta>(emptyMeta);
    const [movementPage, setMovementPage] = useState(1);
    const [users, setUsers] = useState<User[]>([]);
    const [userMeta, setUserMeta] = useState<PaginationMeta>(emptyMeta);
    const [userPage, setUserPage] = useState(1);
    const [newMaterial, setNewMaterial] = useState<NewMaterial>({
        name: '',
        serial_code: '',
        stock: '1',
    });
    const [adjustments, setAdjustments] = useState<Record<number, Adjustment>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [busyId, setBusyId] = useState<number | null>(null);
    const [creating, setCreating] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);

    const loadLoans = useCallback(async () => {
        const params = new URLSearchParams({ per_page: '15', page: String(loanPage) });

        if (status !== 'all') {
            params.set('status', status);
        }

        const response = await api.get<Paginated<Loan>>(`/admin/loans?${params.toString()}`);
        setLoans(response.data);
        setLoanMeta(response.meta);
    }, [loanPage, status]);

    const loadMaterials = useCallback(async () => {
        const params = new URLSearchParams({ per_page: '15', page: String(materialPage) });
        const response = await api.get<Paginated<Material>>(
            `/admin/materials?${params.toString()}`,
        );
        setMaterials(response.data);
        setMaterialMeta(response.meta);
    }, [materialPage]);

    const loadMovements = useCallback(async () => {
        const params = new URLSearchParams({ per_page: '15', page: String(movementPage) });
        const response = await api.get<Paginated<StockMovement>>(
            `/admin/stock-movements?${params.toString()}`,
        );
        setMovements(response.data);
        setMovementMeta(response.meta);
    }, [movementPage]);

    const loadUsers = useCallback(async () => {
        const params = new URLSearchParams({ per_page: '15', page: String(userPage) });
        const response = await api.get<Paginated<User>>(`/admin/users?${params.toString()}`);
        setUsers(response.data);
        setUserMeta(response.meta);
    }, [userPage]);

    useEffect(() => {
        setLoading(true);
        setError('');

        Promise.all([loadLoans(), loadMaterials(), loadMovements(), loadUsers()])
            .catch((caught: unknown) => {
                setError(
                    caught instanceof Error ? caught.message : 'Unable to load admin data.',
                );
            })
            .finally(() => setLoading(false));
    }, [loadLoans, loadMaterials, loadMovements, loadUsers]);

    const refresh = async () => {
        await Promise.all([loadLoans(), loadMaterials(), loadMovements(), loadUsers()]);
    };

    const updateLoan = async (loan: Loan, action: 'approve' | 'reject' | 'return') => {
        setBusyId(loan.id);

        try {
            await api.patch(`/admin/loans/${loan.id}/${action}`);
            showToast(`Borrowing #${loan.id} ${action === 'return' ? 'returned' : `${action}d`}.`);
            await refresh();
        } catch (caught) {
            const message =
                caught instanceof ApiError ? caught.message : 'Unable to update this request.';
            showToast(message, 'error');
        } finally {
            setBusyId(null);
        }
    };

    const saveMaterial = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const stock = Number(newMaterial.stock);

        if (!newMaterial.name.trim() || !newMaterial.serial_code.trim()) {
            showToast('Name and serial code are required.', 'error');
            return;
        }

        if (!Number.isInteger(stock) || stock < 0) {
            showToast('Stock must be zero or a positive whole number.', 'error');
            return;
        }

        setCreating(true);

        try {
            const payload = {
                name: newMaterial.name.trim(),
                serial_code: newMaterial.serial_code.trim(),
                stock,
            };

            if (editingId !== null) {
                await api.put(`/admin/materials/${editingId}`, payload);
                showToast('Material updated.');
            } else {
                await api.post('/admin/materials', payload);
                showToast('Material created.');
            }

            setEditingId(null);
            setNewMaterial({ name: '', serial_code: '', stock: '1' });
            await refresh();
        } catch (caught) {
            const message =
                caught instanceof ApiError ? caught.message : 'Unable to save the material.';
            showToast(message, 'error');
        } finally {
            setCreating(false);
        }
    };

    const startEdit = (material: Material) => {
        setEditingId(material.id);
        setNewMaterial({
            name: material.name,
            serial_code: material.serial_code,
            stock: String(material.stock),
        });
    };

    const cancelEdit = () => {
        setEditingId(null);
        setNewMaterial({ name: '', serial_code: '', stock: '1' });
    };

    const removeMaterial = async (material: Material) => {
        if (!window.confirm(`Delete “${material.name}”? Historical records will be preserved.`)) {
            return;
        }

        setBusyId(material.id);

        try {
            await api.delete(`/admin/materials/${material.id}`);
            if (editingId === material.id) {
                cancelEdit();
            }
            showToast('Material deleted.');
            await refresh();
        } catch (caught) {
            const message =
                caught instanceof ApiError ? caught.message : 'Unable to delete the material.';
            showToast(message, 'error');
        } finally {
            setBusyId(null);
        }
    };

    const adjustStock = async (material: Material) => {
        const adjustment = adjustments[material.id] ?? emptyAdjustment;
        const quantity = Number(adjustment.quantity);

        if (!Number.isInteger(quantity) || quantity < 1) {
            showToast('Quantity must be at least 1.', 'error');
            return;
        }

        setBusyId(material.id);

        try {
            await api.post(`/admin/materials/${material.id}/stock`, {
                direction: adjustment.direction,
                quantity,
                reason: adjustment.reason.trim() || undefined,
            });
            setAdjustments((current) => ({ ...current, [material.id]: emptyAdjustment }));
            showToast('Stock updated.');
            await refresh();
        } catch (caught) {
            const message =
                caught instanceof ApiError ? caught.message : 'Unable to adjust stock.';
            showToast(message, 'error');
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white">
                    <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                    <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                        Admin control
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        All borrowing records, approvals, returns and stock movements.
                    </p>
                </div>
            </div>

            {error && <ErrorBanner message={error} onRetry={() => void refresh()} />}

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 className="font-semibold text-slate-900">Borrowing records</h3>
                        <p className="text-xs text-slate-500">
                            Ownership, class and status are shown from the authenticated profile.
                        </p>
                    </div>
                    <select
                        value={status}
                        onChange={(event) => {
                            setStatus(event.target.value as 'all' | BorrowingStatus);
                            setLoanPage(1);
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                        aria-label="Filter borrowing records"
                    >
                        <option value="all">All statuses</option>
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="borrowed">Borrowed</option>
                        <option value="returned">Returned</option>
                        <option value="rejected">Rejected</option>
                    </select>
                </div>

                {loading ? (
                    <LoadingState label="Loading borrowing records…" />
                ) : loans.length === 0 ? (
                    <EmptyState title="No records found" description="Try another status filter." />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3">User</th>
                                        <th className="px-5 py-3">Material</th>
                                        <th className="px-5 py-3">Qty</th>
                                        <th className="px-5 py-3">Date</th>
                                        <th className="px-5 py-3">Status</th>
                                        <th className="px-5 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {loans.map((loan) => (
                                        <tr key={loan.id} className="hover:bg-slate-50/80">
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-slate-900">
                                                    {loan.user.name}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    Class {loan.user.class ?? '—'}
                                                </p>
                                            </td>
                                            <td className="px-5 py-4 text-slate-700">
                                                {loan.material?.name ?? loan.item_name}
                                            </td>
                                            <td className="px-5 py-4 text-slate-700">
                                                {loan.quantity}
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-600">
                                                {formatDateTime(loan.borrowed_at ?? loan.created_at)}
                                            </td>
                                            <td className="px-5 py-4">
                                                <BorrowingStatusBadge status={loan.status} />
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex justify-end gap-1">
                                                    {loan.status === 'pending' && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                disabled={busyId === loan.id}
                                                                onClick={() =>
                                                                    void updateLoan(loan, 'approve')
                                                                }
                                                                className="rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 disabled:opacity-40"
                                                                title="Approve"
                                                            >
                                                                <Check className="h-4 w-4" />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={busyId === loan.id}
                                                                onClick={() =>
                                                                    void updateLoan(loan, 'reject')
                                                                }
                                                                className="rounded-lg p-2 text-rose-500 transition hover:bg-rose-50 disabled:opacity-40"
                                                                title="Reject"
                                                            >
                                                                <X className="h-4 w-4" />
                                                            </button>
                                                        </>
                                                    )}
                                                    {loan.material &&
                                                        ['approved', 'borrowed'].includes(
                                                            loan.status,
                                                        ) && (
                                                            <button
                                                                type="button"
                                                                disabled={busyId === loan.id}
                                                                onClick={() =>
                                                                    void updateLoan(loan, 'return')
                                                                }
                                                                className="rounded-lg p-2 text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-40"
                                                                title="Confirm return"
                                                            >
                                                                <RotateCcw className="h-4 w-4" />
                                                            </button>
                                                        )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination meta={loanMeta} onChange={setLoanPage} />
                    </>
                )}
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                        <Users className="h-4 w-4 text-indigo-600" />
                        Users
                    </h3>
                    <p className="text-xs text-slate-500">
                        Accounts are read-only here; public registration always creates a normal user.
                    </p>
                </div>
                {loading ? (
                    <LoadingState label="Loading users…" />
                ) : users.length === 0 ? (
                    <EmptyState title="No users yet" description="Registered accounts will appear here." />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[620px] text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3">Name</th>
                                        <th className="px-5 py-3">Email</th>
                                        <th className="px-5 py-3">Class</th>
                                        <th className="px-5 py-3">Role</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {users.map((user) => (
                                        <tr key={user.id}>
                                            <td className="px-5 py-4 font-semibold text-slate-900">
                                                {user.name}
                                            </td>
                                            <td className="px-5 py-4 text-slate-600">{user.email}</td>
                                            <td className="px-5 py-4 text-slate-600">
                                                {user.class ?? '—'}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                        user.is_admin
                                                            ? 'bg-indigo-50 text-indigo-700'
                                                            : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {user.is_admin ? 'Admin' : 'User'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination meta={userMeta} onChange={setUserPage} />
                    </>
                )}
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="font-semibold text-slate-900">Materials and stock</h3>
                    <p className="text-xs text-slate-500">
                        Every adjustment is recorded with the administrator identity.
                    </p>
                </div>

                <form
                    onSubmit={(event) => void saveMaterial(event)}
                    className="grid gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4 sm:grid-cols-[1fr_1fr_120px_auto_auto]"
                >
                    <input
                        type="text"
                        value={newMaterial.name}
                        onChange={(event) =>
                            setNewMaterial((current) => ({
                                ...current,
                                name: event.target.value,
                            }))
                        }
                        placeholder="Material name"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                    />
                    <input
                        type="text"
                        value={newMaterial.serial_code}
                        onChange={(event) =>
                            setNewMaterial((current) => ({
                                ...current,
                                serial_code: event.target.value,
                            }))
                        }
                        placeholder="Serial code"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                    />
                    <input
                        type="number"
                        min={0}
                        value={newMaterial.stock}
                        onChange={(event) =>
                            setNewMaterial((current) => ({
                                ...current,
                                stock: event.target.value,
                            }))
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                    />
                    <button
                        type="submit"
                        disabled={creating}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                    >
                        <Boxes className="h-4 w-4" />
                        {editingId !== null ? 'Update' : 'Add'}
                    </button>
                    {editingId !== null && (
                        <button
                            type="button"
                            onClick={cancelEdit}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                        >
                            Cancel
                        </button>
                    )}
                </form>

                {loading ? (
                    <LoadingState label="Loading stock…" />
                ) : materials.length === 0 ? (
                    <EmptyState title="No materials yet" description="Add the first material above." />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3">Material</th>
                                        <th className="px-5 py-3">Serial</th>
                                        <th className="px-5 py-3">Stock</th>
                                        <th className="px-5 py-3">Adjustment</th>
                                        <th className="px-5 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {materials.map((material) => {
                                        const adjustment =
                                            adjustments[material.id] ?? emptyAdjustment;

                                        return (
                                            <tr key={material.id}>
                                                <td className="px-5 py-4 font-semibold text-slate-900">
                                                    {material.name}
                                                </td>
                                                <td className="px-5 py-4 font-mono text-xs text-slate-500">
                                                    {material.serial_code}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                                                        {material.stock}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <select
                                                            value={adjustment.direction}
                                                            onChange={(event) =>
                                                                setAdjustments((current) => ({
                                                                    ...current,
                                                                    [material.id]: {
                                                                        ...adjustment,
                                                                        direction: event.target
                                                                            .value as 'in' | 'out',
                                                                    },
                                                                }))
                                                            }
                                                            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium"
                                                        >
                                                            <option value="in">Add</option>
                                                            <option value="out">Remove</option>
                                                        </select>
                                                        <input
                                                            type="number"
                                                            min={1}
                                                            value={adjustment.quantity}
                                                            onChange={(event) =>
                                                                setAdjustments((current) => ({
                                                                    ...current,
                                                                    [material.id]: {
                                                                        ...adjustment,
                                                                        quantity:
                                                                            event.target.value,
                                                                    },
                                                                }))
                                                            }
                                                            className="w-20 rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                                                        />
                                                        <input
                                                            type="text"
                                                            value={adjustment.reason}
                                                            onChange={(event) =>
                                                                setAdjustments((current) => ({
                                                                    ...current,
                                                                    [material.id]: {
                                                                        ...adjustment,
                                                                        reason: event.target.value,
                                                                    },
                                                                }))
                                                            }
                                                            placeholder="Reason"
                                                            className="w-40 rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                                                        />
                                                        <button
                                                            type="button"
                                                            disabled={busyId === material.id}
                                                            onClick={() => void adjustStock(material)}
                                                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50"
                                                        >
                                                            Save
                                                        </button>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <div className="flex justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => startEdit(material)}
                                                            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                                            title="Edit material"
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={busyId === material.id}
                                                            onClick={() => void removeMaterial(material)}
                                                            className="rounded-lg p-2 text-rose-500 transition hover:bg-rose-50 disabled:opacity-40"
                                                            title="Delete material"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <Pagination meta={materialMeta} onChange={setMaterialPage} />
                    </>
                )}
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h3 className="font-semibold text-slate-900">Stock movements</h3>
                    <p className="text-xs text-slate-500">
                        Approvals, returns and manual adjustments are logged here.
                    </p>
                </div>
                {loading ? (
                    <LoadingState label="Loading movements…" />
                ) : movements.length === 0 ? (
                    <EmptyState
                        title="No stock movements yet"
                        description="Approve a request or adjust stock to see entries here."
                    />
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[720px] text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3">Material</th>
                                        <th className="px-5 py-3">Movement</th>
                                        <th className="px-5 py-3">Qty</th>
                                        <th className="px-5 py-3">Reason</th>
                                        <th className="px-5 py-3">By</th>
                                        <th className="px-5 py-3">When</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {movements.map((movement) => (
                                        <tr key={movement.id}>
                                            <td className="px-5 py-4 text-slate-700">
                                                {movement.material?.name ?? '—'}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                                        movement.direction === 'in'
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-amber-50 text-amber-700'
                                                    }`}
                                                >
                                                    {movement.direction === 'in' ? 'In' : 'Out'}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-slate-700">
                                                {movement.quantity}
                                            </td>
                                            <td className="px-5 py-4 text-slate-600">
                                                {movement.reason}
                                            </td>
                                            <td className="px-5 py-4 text-slate-600">
                                                {movement.user?.name ?? '—'}
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-500">
                                                {formatDateTime(movement.created_at)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <Pagination meta={movementMeta} onChange={setMovementPage} />
                    </>
                )}
            </section>
        </div>
    );
}
