import { useAuthStore } from '../../store/authStore';
import { AdminDashboard } from './AdminDashboard';
import { EngineerDashboard } from './EngineerDashboard';
import { Navigate } from 'react-router-dom';

export const Dashboard = () => {
    const { user } = useAuthStore();

    // Admins, Overseers, and CEO all share the high-level AdminDashboard
    if (user?.role === 'ADMIN' || user?.role === 'OVERSEER' || user?.role === 'CEO') {
        return <AdminDashboard />;
    }

    if (user?.role === 'INVENTORY') {
        return <Navigate to="/inventory" replace />;
    }

    if (user?.role === 'FINANCE') {
        return <Navigate to="/finance" replace />;
    }

    // Fallback for ENGINEER
    return <EngineerDashboard />;
};
