import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const ROLE_LABELS = {
    cmd: 'CMD',
    gm: 'GM',
    disciplinary_authority: 'Disciplinary Authority',
    enquiry_officer: 'Enquiry Officer',
    controlling_officer: 'Controlling Officer',
    concurrence_committee: 'Concurrence Committee',
    circle_head: 'Circle Head',
    employee: 'Employee',
};

const ROLE_NAV = {
    cmd: [
        { to: '/dashboard', label: '📊 Dashboard' },
        { to: '/complaints', label: '📋 All Cases' },
    ],
    gm: [
        { to: '/dashboard', label: '📊 Dashboard' },
        { to: '/complaints', label: '📋 All Cases' },
    ],
    disciplinary_authority: [
        { to: '/dashboard', label: '📊 Dashboard' },
        { to: '/complaints', label: '📋 Cases' },
        { to: '/complaints/new', label: '➕ Register Case' },
    ],
    enquiry_officer: [
        { to: '/dashboard', label: '📊 Dashboard' },
        { to: '/complaints', label: '📋 My Cases' },
    ],
    controlling_officer: [
        { to: '/dashboard', label: '📊 Dashboard' },
        { to: '/complaints', label: '📋 Circle Cases' },
    ],
    concurrence_committee: [
        { to: '/dashboard', label: '📊 Dashboard' },
        { to: '/complaints', label: '📋 Review Cases' },
    ],
    circle_head: [
        { to: '/dashboard', label: '📊 Dashboard' },
        { to: '/complaints', label: '📋 Circle Cases' },
    ],
    employee: [
        { to: '/dashboard', label: '📊 My Cases' },
    ],
};

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [collapsed, setCollapsed] = useState(false);

    const navItems = ROLE_NAV[user?.role] || [];

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className={`sidebar transition-all duration-300 ${collapsed ? 'w-16' : 'w-60'}`}
            style={{ width: collapsed ? '64px' : '240px' }}>
            {/* Logo */}
            <div className="p-4 border-b border-slate-800">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center flex-shrink-0 text-sm font-bold">T</div>
                    {!collapsed && (
                        <div>
                            <div className="text-xs font-bold text-white leading-tight">TGNPDCL</div>
                            <div className="text-[10px] text-slate-500 leading-tight">DCMTS</div>
                        </div>
                    )}
                    <button className="ml-auto text-slate-500 hover:text-slate-300 transition-colors text-xs"
                        onClick={() => setCollapsed(!collapsed)}>
                        {collapsed ? '→' : '←'}
                    </button>
                </div>
            </div>

            {/* User info */}
            {!collapsed && (
                <div className="p-3 mx-3 mt-3 rounded-xl bg-blue-900/20 border border-blue-900/30">
                    <div className="text-xs font-semibold text-slate-200 truncate">{user?.fullName || user?.username}</div>
                    <div className="text-[10px] text-blue-400 mt-0.5">{ROLE_LABELS[user?.role] || user?.role}</div>
                    {user?.circleId && <div className="text-[10px] text-slate-500">{user.circleId}</div>}
                </div>
            )}

            {/* Nav items */}
            <nav className="flex-1 p-2 mt-2 space-y-0.5">
                {navItems.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) =>
                            `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 ${isActive
                                ? 'bg-blue-600/20 text-blue-400 border border-blue-600/30'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                            }`
                        }
                    >
                        <span className="flex-shrink-0">{item.label.split(' ')[0]}</span>
                        {!collapsed && <span className="truncate">{item.label.split(' ').slice(1).join(' ')}</span>}
                    </NavLink>
                ))}
            </nav>

            {/* Logout */}
            <div className="p-3 border-t border-slate-800">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-red-400 hover:bg-red-900/10 transition-all"
                >
                    <span>🚪</span>
                    {!collapsed && <span>Logout</span>}
                </button>
            </div>
        </div>
    );
}
