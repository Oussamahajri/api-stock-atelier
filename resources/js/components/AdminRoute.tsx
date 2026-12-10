import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';

export function AdminRoute({ children }: { children: ReactNode }) {
    const { user } = useAuth();

    if (!user?.is_admin) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
}
