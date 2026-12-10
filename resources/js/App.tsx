import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AdminRoute } from './components/AdminRoute';
import { AppShell } from './components/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { DashboardPage } from './pages/DashboardPage';
import { LoanDetailPage } from './pages/LoanDetailPage';
import { LoanFormPage } from './pages/LoanFormPage';
import { LoansPage } from './pages/LoansPage';
import { LoginPage } from './pages/LoginPage';
import { AdminPage } from './pages/AdminPage';
import { MaterialsPage } from './pages/MaterialsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { TagsPage } from './pages/TagsPage';

function ProtectedLayout() {
    return (
        <ProtectedRoute>
            <AppShell>
                <Outlet />
            </AppShell>
        </ProtectedRoute>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <ToastProvider>
                    <Routes>
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                        <Route element={<ProtectedLayout />}>
                            <Route path="/dashboard" element={<DashboardPage />} />
                            <Route path="/loans" element={<LoansPage />} />
                            <Route path="/loans/new" element={<LoanFormPage />} />
                            <Route path="/loans/:id" element={<LoanDetailPage />} />
                            <Route path="/loans/:id/edit" element={<LoanFormPage />} />
                            <Route path="/materials" element={<MaterialsPage />} />
                            <Route path="/tags" element={<TagsPage />} />
                            <Route
                                path="/admin"
                                element={
                                    <AdminRoute>
                                        <AdminPage />
                                    </AdminRoute>
                                }
                            />
                        </Route>
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                </ToastProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}
