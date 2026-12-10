import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    ArrowRight,
    GraduationCap,
    LockKeyhole,
    Mail,
    PackageOpen,
    UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';
import type { FieldErrors } from '../lib/types';
import { FieldError } from '../components/ui';

export function RegisterPage() {
    const { register } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();

    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [className, setClassName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirmation, setPasswordConfirmation] = useState('');
    const [errors, setErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError('');

        const localErrors: FieldErrors = {};

        if (!firstName.trim()) {
            localErrors.first_name = ['First name is required.'];
        }

        if (!lastName.trim()) {
            localErrors.last_name = ['Last name is required.'];
        }

        if (!className.trim()) {
            localErrors.class = ['Class is required.'];
        }

        if (!email.trim()) {
            localErrors.email = ['Email is required.'];
        }

        if (password.length < 8) {
            localErrors.password = ['Password must be at least 8 characters.'];
        }

        if (password !== passwordConfirmation) {
            localErrors.password_confirmation = ['Passwords do not match.'];
        }

        if (Object.keys(localErrors).length > 0) {
            setErrors(localErrors);
            return;
        }

        setErrors({});
        setSubmitting(true);

        try {
            const message = await register(
                firstName.trim(),
                lastName.trim(),
                className.trim(),
                email.trim(),
                password,
                passwordConfirmation,
            );
            showToast(message);
            navigate('/login', { replace: true, state: { notice: message } });
        } catch (error) {
            if (error instanceof ApiError) {
                setErrors(error.errors);
                setFormError(
                    Object.keys(error.errors).length > 0
                        ? 'Please correct the highlighted fields.'
                        : error.message,
                );
            } else {
                setFormError('Unable to reach the API. Check that the backend is running.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
            <div className="flex items-center justify-center px-5 py-10 sm:px-10">
                <div className="w-full max-w-md">
                    <div className="mb-8 flex items-center gap-3 lg:hidden">
                        <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-950 text-white">
                            <PackageOpen className="h-5 w-5" />
                        </div>
                        <p className="font-semibold text-slate-900">Atelier Stock</p>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">
                        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                            Create your account
                        </h2>
                        <p className="mt-2 text-sm text-slate-500">
                            Borrow materials and follow every request from one place.
                        </p>

                        {formError && (
                            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                                {formError}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                            <div className="grid gap-5 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="first_name"
                                        className="mb-1.5 block text-sm font-medium text-slate-700"
                                    >
                                        First name
                                    </label>
                                    <div className="relative">
                                        <UserRound className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                        <input
                                            id="first_name"
                                            type="text"
                                            autoComplete="given-name"
                                            value={firstName}
                                            onChange={(event) => setFirstName(event.target.value)}
                                            placeholder="Ada"
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                                        />
                                    </div>
                                    <FieldError message={errors.first_name?.[0]} />
                                </div>

                                <div>
                                    <label
                                        htmlFor="last_name"
                                        className="mb-1.5 block text-sm font-medium text-slate-700"
                                    >
                                        Last name
                                    </label>
                                    <div className="relative">
                                        <UserRound className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                        <input
                                            id="last_name"
                                            type="text"
                                            autoComplete="family-name"
                                            value={lastName}
                                            onChange={(event) => setLastName(event.target.value)}
                                            placeholder="Lovelace"
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                                        />
                                    </div>
                                    <FieldError message={errors.last_name?.[0]} />
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="class"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    Class
                                </label>
                                <div className="relative">
                                    <GraduationCap className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                    <input
                                        id="class"
                                        type="text"
                                        value={className}
                                        onChange={(event) => setClassName(event.target.value)}
                                        placeholder="e.g. 12A"
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                                    />
                                </div>
                                <FieldError message={errors.class?.[0]} />
                            </div>

                            <div>
                                <label
                                    htmlFor="email"
                                    className="mb-1.5 block text-sm font-medium text-slate-700"
                                >
                                    Email address
                                </label>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                    <input
                                        id="email"
                                        type="email"
                                        autoComplete="email"
                                        value={email}
                                        onChange={(event) => setEmail(event.target.value)}
                                        placeholder="you@example.com"
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                                    />
                                </div>
                                <FieldError message={errors.email?.[0]} />
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="password"
                                        className="mb-1.5 block text-sm font-medium text-slate-700"
                                    >
                                        Password
                                    </label>
                                    <div className="relative">
                                        <LockKeyhole className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                        <input
                                            id="password"
                                            type="password"
                                            autoComplete="new-password"
                                            value={password}
                                            onChange={(event) => setPassword(event.target.value)}
                                            placeholder="Min. 8 characters"
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                                        />
                                    </div>
                                    <FieldError message={errors.password?.[0]} />
                                </div>

                                <div>
                                    <label
                                        htmlFor="password_confirmation"
                                        className="mb-1.5 block text-sm font-medium text-slate-700"
                                    >
                                        Confirm password
                                    </label>
                                    <div className="relative">
                                        <LockKeyhole className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                        <input
                                            id="password_confirmation"
                                            type="password"
                                            autoComplete="new-password"
                                            value={passwordConfirmation}
                                            onChange={(event) =>
                                                setPasswordConfirmation(event.target.value)
                                            }
                                            placeholder="Repeat password"
                                            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                                        />
                                    </div>
                                    <FieldError message={errors.password_confirmation?.[0]} />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70"
                            >
                                {submitting ? 'Creating account…' : 'Create Account'}
                                {!submitting && <ArrowRight className="h-4 w-4" />}
                            </button>
                        </form>

                        <p className="mt-6 text-center text-sm text-slate-500">
                            Already registered?{' '}
                            <Link
                                to="/login"
                                className="font-semibold text-indigo-600 hover:text-indigo-700"
                            >
                                Sign in
                            </Link>
                        </p>
                    </div>
                </div>
            </div>

            <div className="hidden flex-col justify-center bg-slate-950 p-12 text-white lg:flex">
                <div className="max-w-lg">
                    <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
                        Built for workshops
                    </p>
                    <h1 className="mt-4 text-4xl font-semibold leading-tight tracking-tight">
                        Request, approve and track every material borrow.
                    </h1>
                    <p className="mt-5 text-base leading-7 text-slate-400">
                        Your class and full name travel with each request, while stock movements
                        are recorded automatically from the authenticated account.
                    </p>
                </div>
            </div>
        </div>
    );
}
