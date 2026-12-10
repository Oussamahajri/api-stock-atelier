import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import type { FieldErrors, Tag } from '../lib/types';
import { useToast } from '../context/ToastContext';
import { ErrorBanner, FieldError, LoadingState } from '../components/ui';

export function TagsPage() {
    const { showToast } = useToast();
    const [tags, setTags] = useState<Tag[]>([]);
    const [newName, setNewName] = useState('');
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editingName, setEditingName] = useState('');
    const [errors, setErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState('');
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setFormError('');

        try {
            const response = await api.get<{ data: Tag[] }>('/tags');
            setTags(response.data);
        } catch (caught) {
            setFormError(caught instanceof Error ? caught.message : 'Unable to load tags.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    const createTag = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrors({});
        setFormError('');

        if (!newName.trim()) {
            setErrors({ name: ['Tag name is required.'] });
            return;
        }

        setBusy(true);

        try {
            const response = await api.post<{ data: Tag }>('/tags', {
                name: newName.trim(),
            });
            setTags((current) =>
                [...current, response.data].sort((left, right) =>
                    left.name.localeCompare(right.name),
                ),
            );
            setNewName('');
            showToast('Tag created.');
        } catch (caught) {
            if (caught instanceof ApiError) {
                setErrors(caught.errors);
                setFormError(
                    Object.keys(caught.errors).length > 0
                        ? 'Please correct the highlighted field.'
                        : caught.message,
                );
            } else {
                setFormError('Unable to reach the API. Check that the backend is running.');
            }
        } finally {
            setBusy(false);
        }
    };

    const saveEdit = async (tag: Tag) => {
        if (!editingName.trim()) {
            setErrors({ name: ['Tag name is required.'] });
            return;
        }

        setBusy(true);
        setErrors({});
        setFormError('');

        try {
            const response = await api.put<{ data: Tag }>(`/tags/${tag.id}`, {
                name: editingName.trim(),
            });
            setTags((current) =>
                current
                    .map((item) => (item.id === response.data.id ? response.data : item))
                    .sort((left, right) => left.name.localeCompare(right.name)),
            );
            setEditingId(null);
            setEditingName('');
            showToast('Tag updated.');
        } catch (caught) {
            if (caught instanceof ApiError) {
                setErrors(caught.errors);
                setFormError(
                    Object.keys(caught.errors).length > 0
                        ? 'Please correct the highlighted field.'
                        : caught.message,
                );
            } else {
                setFormError('Unable to reach the API. Check that the backend is running.');
            }
        } finally {
            setBusy(false);
        }
    };

    const removeTag = async (tag: Tag) => {
        if (!window.confirm(`Delete tag “${tag.name}”?`)) {
            return;
        }

        setBusy(true);

        try {
            await api.delete(`/tags/${tag.id}`);
            setTags((current) => current.filter((item) => item.id !== tag.id));
            showToast('Tag deleted.');
        } catch (caught) {
            const message =
                caught instanceof ApiError ? caught.message : 'Unable to delete this tag.';
            showToast(message, 'error');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <div>
                <h2 className="text-xl font-semibold tracking-tight text-slate-900">Tags</h2>
                <p className="mt-1 text-sm text-slate-500">
                    Organize loans with reusable categories.
                </p>
            </div>

            {formError && <ErrorBanner message={formError} onRetry={() => void load()} />}

            <form
                onSubmit={createTag}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
                <h3 className="font-semibold text-slate-900">Add a tag</h3>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
                    <div className="flex-1">
                        <label htmlFor="new_tag" className="sr-only">
                            Tag name
                        </label>
                        <input
                            id="new_tag"
                            type="text"
                            value={newName}
                            onChange={(event) => setNewName(event.target.value)}
                            placeholder="e.g. Safety"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                        />
                        <FieldError message={errors.name?.[0]} />
                    </div>
                    <button
                        type="submit"
                        disabled={busy}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:opacity-60"
                    >
                        <Plus className="h-4 w-4" />
                        Add tag
                    </button>
                </div>
            </form>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {loading ? (
                    <LoadingState label="Loading tags…" />
                ) : tags.length === 0 ? (
                    <div className="px-6 py-12 text-center text-sm text-slate-500">
                        No tags yet. Add your first category above.
                    </div>
                ) : (
                    <ul className="divide-y divide-slate-100">
                        {tags.map((tag) => (
                            <li
                                key={tag.id}
                                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                            >
                                {editingId === tag.id ? (
                                    <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                                        <input
                                            type="text"
                                            value={editingName}
                                            onChange={(event) =>
                                                setEditingName(event.target.value)
                                            }
                                            className="w-full rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-sm outline-none focus:ring-4 focus:ring-indigo-100"
                                            aria-label={`Edit ${tag.name}`}
                                        />
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() => void saveEdit(tag)}
                                                className="rounded-lg bg-emerald-600 p-2 text-white transition hover:bg-emerald-700 disabled:opacity-60"
                                                aria-label="Save tag"
                                            >
                                                <Check className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingId(null);
                                                    setEditingName('');
                                                    setErrors({});
                                                }}
                                                className="rounded-lg bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200"
                                                aria-label="Cancel editing"
                                            >
                                                <X className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <div className="flex items-center gap-3">
                                            <span className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-600">
                                                {tag.name.slice(0, 2).toUpperCase()}
                                            </span>
                                            <div>
                                                <p className="text-sm font-semibold text-slate-900">
                                                    {tag.name}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    ID #{tag.id}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex gap-1">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setEditingId(tag.id);
                                                    setEditingName(tag.name);
                                                    setErrors({});
                                                }}
                                                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                                aria-label={`Edit ${tag.name}`}
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() => void removeTag(tag)}
                                                className="rounded-lg p-2 text-rose-500 transition hover:bg-rose-50 disabled:opacity-60"
                                                aria-label={`Delete ${tag.name}`}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
