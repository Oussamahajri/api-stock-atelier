import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { api, ApiError, unwrap } from '../lib/api';
import { todayString } from '../lib/format';
import type { FieldErrors, Loan, Tag } from '../lib/types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ErrorBanner, FieldError, LoadingState } from '../components/ui';

interface LoanFormState {
    item_name: string;
    serial_code: string;
    quantity: string;
    due_date: string;
    is_returned: boolean;
    tags: number[];
}

const initialForm: LoanFormState = {
    item_name: '',
    serial_code: '',
    quantity: '1',
    due_date: todayString(),
    is_returned: false,
    tags: [],
};

export function LoanFormPage() {
    const { id } = useParams<{ id: string }>();
    const loanId = id ?? '';
    const isEdit = Boolean(id);
    const navigate = useNavigate();
    const { user } = useAuth();
    const { showToast } = useToast();
    const adminBlocked = user?.is_admin === true && !isEdit;

    const [form, setForm] = useState<LoanFormState>(initialForm);
    const [tags, setTags] = useState<Tag[]>([]);
    const [errors, setErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState('');
    const [materialRequest, setMaterialRequest] = useState(false);
    const [loading, setLoading] = useState(isEdit);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let active = true;

        async function load() {
            try {
                const tagResponse = await api.get<{ data: Tag[] }>('/tags');

                if (active) {
                    setTags(tagResponse.data);
                }

                if (isEdit) {
                    const loan = unwrap(await api.get<{ data: Loan }>(`/loans/${loanId}`));

                    if (active) {
                        setMaterialRequest(Boolean(loan.material));

                        if (loan.material) {
                            setFormError(
                                'Material requests cannot be edited. Approvals and returns are handled by an administrator.',
                            );
                        }

                        setForm({
                            item_name: loan.item_name,
                            serial_code: loan.serial_code ?? '',
                            quantity: String(loan.quantity),
                            due_date: loan.due_date ?? '',
                            is_returned: loan.is_returned,
                            tags: loan.tags.map((tag) => tag.id),
                        });
                    }
                }
            } catch (caught) {
                if (active) {
                    setFormError(
                        caught instanceof Error
                            ? caught.message
                            : 'Unable to load the form data.',
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        void load();

        return () => {
            active = false;
        };
    }, [isEdit, loanId]);

    const toggleTag = (tagId: number) => {
        setForm((current) => ({
            ...current,
            tags: current.tags.includes(tagId)
                ? current.tags.filter((value) => value !== tagId)
                : [...current.tags, tagId],
        }));
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (materialRequest || adminBlocked) {
            return;
        }

        setFormError('');

        const localErrors: FieldErrors = {};
        const quantity = Number(form.quantity);

        if (!form.item_name.trim()) {
            localErrors.item_name = ['Item name is required.'];
        } else if (form.item_name.trim().length > 255) {
            localErrors.item_name = ['Item name must not exceed 255 characters.'];
        }

        if (!form.serial_code.trim()) {
            localErrors.serial_code = ['Serial code is required.'];
        } else if (form.serial_code.trim().length > 255) {
            localErrors.serial_code = ['Serial code must not exceed 255 characters.'];
        }

        if (!Number.isInteger(quantity) || quantity < 1) {
            localErrors.quantity = ['Quantity must be a whole number of at least 1.'];
        }

        if (!form.due_date) {
            localErrors.due_date = ['Due date is required.'];
        }

        if (Object.keys(localErrors).length > 0) {
            setErrors(localErrors);
            return;
        }

        const payload = {
            item_name: form.item_name.trim(),
            serial_code: form.serial_code.trim(),
            quantity,
            due_date: form.due_date,
            is_returned: form.is_returned,
            tags: form.tags,
        };

        setErrors({});
        setSubmitting(true);

        try {
            if (isEdit) {
                await api.put(`/loans/${loanId}`, payload);
                showToast('Loan updated.');
            } else {
                await api.post('/loans', payload);
                showToast('Loan created.');
            }

            navigate('/loans');
        } catch (caught) {
            if (caught instanceof ApiError) {
                setErrors(caught.errors);
                setFormError(
                    Object.keys(caught.errors).length > 0
                        ? 'Please correct the highlighted fields.'
                        : caught.message,
                );
            } else {
                setFormError('Unable to reach the API. Check that the backend is running.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <LoadingState label="Preparing the form…" />;
    }

    const tagError = errors.tags?.[0] ?? errors['tags.0']?.[0];

    return (
        <div className="mx-auto max-w-4xl space-y-6">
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
                        {isEdit ? 'Edit loan' : 'New loan'}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        {isEdit
                            ? 'Update the details of this loan.'
                            : 'Add a new item to your equipment registry.'}
                    </p>
                </div>
            </div>

            {adminBlocked && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
                    Administrator accounts manage inventory and requests; they cannot create loans.
                </div>
            )}

            {formError && <ErrorBanner message={formError} />}

            <form
                onSubmit={handleSubmit}
                className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
            >
                <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                        <label
                            htmlFor="item_name"
                            className="mb-1.5 block text-sm font-medium text-slate-700"
                        >
                            Item name
                        </label>
                        <input
                            id="item_name"
                            type="text"
                            value={form.item_name}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    item_name: event.target.value,
                                }))
                            }
                            placeholder="e.g. Laptop Dell"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                        />
                        <FieldError message={errors.item_name?.[0]} />
                    </div>

                    <div>
                        <label
                            htmlFor="serial_code"
                            className="mb-1.5 block text-sm font-medium text-slate-700"
                        >
                            Serial code
                        </label>
                        <input
                            id="serial_code"
                            type="text"
                            value={form.serial_code}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    serial_code: event.target.value,
                                }))
                            }
                            placeholder="e.g. LAP-001"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                        />
                        <FieldError message={errors.serial_code?.[0]} />
                    </div>

                    <div>
                        <label
                            htmlFor="quantity"
                            className="mb-1.5 block text-sm font-medium text-slate-700"
                        >
                            Quantity
                        </label>
                        <input
                            id="quantity"
                            type="number"
                            min={1}
                            step={1}
                            value={form.quantity}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    quantity: event.target.value,
                                }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                        />
                        <FieldError message={errors.quantity?.[0]} />
                    </div>

                    <div>
                        <label
                            htmlFor="due_date"
                            className="mb-1.5 block text-sm font-medium text-slate-700"
                        >
                            Due date
                        </label>
                        <input
                            id="due_date"
                            type="date"
                            value={form.due_date}
                            onChange={(event) =>
                                setForm((current) => ({
                                    ...current,
                                    due_date: event.target.value,
                                }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                        />
                        <FieldError message={errors.due_date?.[0]} />
                    </div>
                </div>

                <div>
                    <p className="mb-2 text-sm font-medium text-slate-700">Tags</p>
                    <div className="flex flex-wrap gap-2">
                        {tags.length === 0 ? (
                            <p className="text-sm text-slate-500">
                                No tags available. Add some from the Tags page.
                            </p>
                        ) : (
                            tags.map((tag) => {
                                const selected = form.tags.includes(tag.id);

                                return (
                                    <button
                                        key={tag.id}
                                        type="button"
                                        onClick={() => toggleTag(tag.id)}
                                        className={`rounded-full border px-3.5 py-2 text-sm font-medium transition ${
                                            selected
                                                ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                                                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-600'
                                        }`}
                                    >
                                        {tag.name}
                                    </button>
                                );
                            })
                        )}
                    </div>
                    <FieldError message={tagError} />
                </div>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <input
                        type="checkbox"
                        checked={form.is_returned}
                        onChange={(event) =>
                            setForm((current) => ({
                                ...current,
                                is_returned: event.target.checked,
                            }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-sm font-medium text-slate-700">
                        This loan has been returned
                    </span>
                </label>

                <div className="flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
                    <Link
                        to="/loans"
                        className="rounded-xl border border-slate-200 px-5 py-2.5 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        Cancel
                    </Link>
                    <button
                        type="submit"
                        disabled={submitting || materialRequest || adminBlocked}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70"
                    >
                        <Save className="h-4 w-4" />
                        {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create loan'}
                    </button>
                </div>
            </form>
        </div>
    );
}
