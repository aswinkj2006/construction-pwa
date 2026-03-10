import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from '../features/auth/LoginPage';
import { Dashboard } from '../features/dashboard/Dashboard';
import { ProjectListPage } from '../features/projects/ProjectListPage';
import { ProjectDetailPage } from '../features/projects/ProjectDetailPage';
import { DPRFormPage } from '../features/dpr/DPRFormPage';
import { LaborListPage } from '../features/labor/LaborListPage';
import { WeeklyBillPage } from '../features/labor/WeeklyBillPage';
import { AppShell } from '../components/layout/AppShell';
import { ProtectedRoute } from './ProtectedRoute';
import { RequestListPage } from '../features/requests/RequestListPage';
import { BillApprovalPage } from '../features/labor/BillApprovalPage';
import { InventoryDashboard } from '../features/inventory/InventoryDashboard';
import { FinanceDashboard } from '../features/finance/FinanceDashboard';
import { ProfilePage } from '../features/settings/ProfilePage';

export function AppRouter() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<LoginPage />} />

                <Route element={<ProtectedRoute />}>
                    <Route element={<AppShell />}>
                        <Route path="/" element={<Navigate to="/dashboard" replace />} />
                        <Route path="/dashboard" element={<Dashboard />} />

                        {/* Projects */}
                        <Route path="/projects" element={<ProjectListPage />} />
                        <Route path="/projects/:id" element={<ProjectDetailPage />} />

                        {/* DPR */}
                        <Route path="/dpr/new" element={<DPRFormPage />} />

                        {/* Labor */}
                        <Route path="/labor" element={<LaborListPage />} />
                        <Route path="/labor/bill" element={<WeeklyBillPage />} />
                        <Route path="/labor/bills/approval" element={<BillApprovalPage />} />

                        {/* Requests */}
                        <Route path="/requests" element={<RequestListPage />} />
                        <Route path="/materials" element={<Navigate to="/requests" replace />} />
                        <Route path="/machinery" element={<Navigate to="/requests" replace />} />

                        {/* Procurement / Inventory */}
                        <Route path="/inventory" element={<InventoryDashboard />} />

                        {/* Finance */}
                        <Route path="/finance" element={<FinanceDashboard />} />

                        {/* Settings / Profile */}
                        <Route path="/settings" element={<ProfilePage />} />
                    </Route>
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
