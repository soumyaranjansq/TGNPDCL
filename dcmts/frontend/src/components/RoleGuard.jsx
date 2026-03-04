import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function RoleGuard({ children, allowedRoles }) {
    const { user, isAuthenticated } = useAuth();

    if (!isAuthenticated) return <Navigate to="/login" replace />;
    if (allowedRoles && !allowedRoles.includes(user?.role)) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="glass p-8 text-center max-w-md">
                    <div className="text-6xl mb-4">🔒</div>
                    <h2 className="text-xl font-bold text-red-400 mb-2">Access Denied</h2>
                    <p className="text-slate-400 text-sm">You do not have permission to access this page.</p>
                    <p className="text-slate-500 text-xs mt-2">Required role: {allowedRoles.join(', ')}</p>
                </div>
            </div>
        );
    }
    return children;
}
