import { useCallback, useEffect, useState } from 'react';
import { Boxes, Search } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { Material, PaginationMeta, Paginated } from '../lib/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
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

export function MaterialsPage() {
    const { user } = useAuth();
    const { showToast } = useToast();
    const isAdmin = user?.is_admin === true;
    const [materials, setMaterials] = useState<Material[]>([]);
    const [meta, setMeta] = useState<PaginationMeta>(emptyMeta);
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [quantities, setQuantities] = useState<Record<number, string>>({});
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
            const params = new URLSearchParams({ per_page: '15', page: String(page), available: 'true' });

            if (search) {
                params.set('search', search);
            }

            const response = await api.get<Paginated<Material>>(`/materials?${params.toString()}`);
            setMaterials(response.data);
            setMeta(response.meta);
        } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'Unable to load materials.');
        } finally {
            setLoading(false);
        }
    }, [search, page]);

    useEffect(() => {
        void load();
    }, [load]);

    const borrow = async (material: Material) => {
        if (isAdmin) {
            showToast('Administrator accounts cannot request materials.', 'error');
            return;
        }

        const quantity = Number(quantities[material.id] ?? '1');

        if (!Number.isInteger(quantity) || quantity < 1) {
            showToast('Enter a quantity of at least 1.', 'error');
            return;
        }

        if (quantity > material.stock) {
            showToast(`Only ${material.stock} available.`, 'error');
            return;
        }

        setBusyId(material.id);

        try {
            await api.post(`/materials/${material.id}/borrow`, { quantity });
            showToast(`Request sent for ${quantity} × ${material.name}.`);
            setQuantities((current) => ({ ...current, [material.id]: '1' }));
            await load();
        } catch (caught) {
            const message =
                caught instanceof ApiError ? caught.message : 'Unable to send the borrow request.';
            showToast(message, 'error');
        } finally {
            setBusyId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                    Available materials
                </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        {isAdmin
                            ? 'Inventory overview for administrators. Use Admin control to manage stock and requests.'
                            : 'Request the quantity you need. Requests start as Pending until the admin approves them.'}
                    </p>
            </div>

            <div className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <Search className="pointer-events-none absolute left-7 top-7 h-5 w-5 text-slate-400" />
                <input
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Search materials…"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                />
            </div>

            {error && <ErrorBanner message={error} onRetry={() => void load()} />}

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {loading ? (
                    <LoadingState label="Loading materials…" />
                ) : materials.length === 0 ? (
                    <EmptyState
                        title="No materials available"
                        description="Try a different search or check again after stock is replenished."
                    />
                ) : (
                    <>
                        <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
                            {materials.map((material) => (
                                <div
                                    key={material.id}
                                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                                            <Boxes className="h-5 w-5" />
                                        </div>
                                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                            {material.stock} available
                                        </span>
                                    </div>
                                    <h3 className="mt-4 font-semibold text-slate-900">
                                        {material.name}
                                    </h3>
                                    <p className="mt-1 font-mono text-xs text-slate-500">
                                        {material.serial_code}
                                    </p>

                                    {isAdmin ? (
                                        <p className="mt-5 rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-500">
                                            Inventory managed in Admin control.
                                        </p>
                                    ) : (
                                        <div className="mt-5 flex items-end gap-3">
                                            <label className="flex-1">
                                                <span className="mb-1.5 block text-xs font-medium text-slate-500">
                                                    Quantity
                                                </span>
                                                <input
                                                    type="number"
                                                    min={1}
                                                    max={material.stock}
                                                    value={quantities[material.id] ?? '1'}
                                                    onChange={(event) =>
                                                        setQuantities((current) => ({
                                                            ...current,
                                                            [material.id]: event.target.value,
                                                        }))
                                                    }
                                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                                                />
                                            </label>
                                            <button
                                                type="button"
                                                disabled={
                                                    busyId === material.id || material.stock < 1
                                                }
                                                onClick={() => void borrow(material)}
                                                className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                {busyId === material.id ? 'Sending…' : 'Request'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                        <Pagination meta={meta} onChange={setPage} />
                    </>
                )}
            </div>
        </div>
    );
}
