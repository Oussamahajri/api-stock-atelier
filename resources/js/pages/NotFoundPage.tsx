import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export function NotFoundPage() {
    return (
        <div className="grid min-h-screen place-items-center bg-slate-50 px-5">
            <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-9 text-center shadow-xl shadow-slate-200/60">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Compass className="h-6 w-6" />
                </div>
                <h1 className="mt-5 text-xl font-semibold text-slate-900">Page not found</h1>
                <p className="mt-2 text-sm text-slate-500">
                    The page you are looking for does not exist in this application.
                </p>
                <Link
                    to="/dashboard"
                    className="mt-6 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
                >
                    Go to dashboard
                </Link>
            </div>
        </div>
    );
}
