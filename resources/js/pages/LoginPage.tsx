import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, LockKeyhole, Mail, PackageOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/api';
import type { FieldErrors } from '../lib/types';
import { FieldError } from '../components/ui';

export function LoginPage() {
    const { login } = useAuth();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const location = useLocation();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errors, setErrors] = useState<FieldErrors>({});
    const [formError, setFormError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const state = location.state as { from?: string; notice?: string } | null;
    const redirectTo = state?.from ?? '/dashboard';
    const notice = state?.notice;

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError('');

        const localErrors: FieldErrors = {};

        if (!email.trim()) {
            localErrors.email = ['Email is required.'];
        }

        if (!password) {
            localErrors.password = ['Password is required.'];
        }

        if (Object.keys(localErrors).length > 0) {
            setErrors(localErrors);
            return;
        }

        setErrors({});
        setSubmitting(true);

        try {
            await login(email, password);
            showToast('Welcome back.');
            navigate(redirectTo, { replace: true });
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
            <div className="hidden flex-col justify-between bg-slate-950 p-12 text-white lg:flex">
                <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-sky-400 shadow-lg shadow-indigo-900/40">
                        <PackageOpen className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="font-semibold">Atelier Stock</p>
                        <p className="text-xs text-slate-500">Inventory control</p>
                    </div>
                </div>

                <div className="max-w-lg">
                    <h1 className="text-4xl font-semibold leading-tight tracking-tight">
                        Every tool, every loan,
                        <span className="text-indigo-400"> one clear view.</span>
                    </h1>
                    <p className="mt-5 text-base leading-7 text-slate-400">
                        Manage laboratory equipment, track returns, and keep your team
                        accountable with a fast, focused workspace.
                    </p>
                    <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-8">
                        <div>
                            <p className="text-2xl font-semibold text-white">Live</p>
                            <p className="text-xs text-slate-500">API data</p>
                        </div>
                        <div>
                            <p className="text-2xl font-semibold text-white">Roles</p>
                            <p className="text-xs text-slate-500">Ownership safe</p>
                        </div>
                        <div>
                            <p className="text-2xl font-semibold text-white">Fast</p>
                            <p className="text-xs text-slate-500">React + Vite</p>
                        </div>
                    </div>
                </div>

                <p className="text-xs text-slate-600">Laravel 13 · Sanctum · MariaDB</p>
            </div>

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
                            Sign in to your workspace
                        </h2>
                        <p className="mt-2 text-sm text-slate-500">
                            Enter your credentials to continue.
                        </p>

                        {notice && (
                            <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                                {notice}
                            </div>
                        )}

                        {formError && (
                            <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                                {formError}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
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
                                        autoComplete="current-password"
                                        value={password}
                                        onChange={(event) => setPassword(event.target.value)}
                                        placeholder="Your password"
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                                    />
                                </div>
                                <FieldError message={errors.password?.[0]} />
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-70"
                            >
                                {submitting ? 'Signing in…' : 'Sign in'}
                                {!submitting && <ArrowRight className="h-4 w-4" />}
                            </button>
                        </form>

                        <p className="mt-6 text-center text-sm text-slate-500">
                            No account?{' '}
                            <Link
                                to="/register"
                                className="font-semibold text-indigo-600 hover:text-indigo-700"
                            >
                                Create one
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
