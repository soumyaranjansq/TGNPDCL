import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const ROLE_REDIRECT = {
    cmd: '/dashboard',
    gm: '/dashboard',
    disciplinary_authority: '/dashboard',
    enquiry_officer: '/complaints',
    controlling_officer: '/complaints',
    concurrence_committee: '/complaints',
    circle_head: '/dashboard',
    employee: '/dashboard',
};

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const user = await login(username, password);
            navigate(ROLE_REDIRECT[user.role] || '/dashboard');
        } catch (err) {
            setError(err.response?.data?.detail || 'Invalid credentials');
        } finally {
            setLoading(false);
        }
    };

    const DEMO_USERS = [
        { username: 'cmd_user', role: 'CMD' },
        { username: 'da_user', role: 'Disciplinary Authority' },
        { username: 'eo_user', role: 'Enquiry Officer' },
        { username: 'co_user', role: 'Controlling Officer' },
        { username: 'employee_user', role: 'Employee' },
    ];

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 relative overflow-hidden">
            {/* Background gradient orbs */}
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-violet-600/10 rounded-full blur-3xl" />

            <div className="w-full max-w-md px-4 animate-fade-in">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 mb-4 shadow-lg shadow-blue-900/50">
                        <span className="text-2xl font-black text-white">T</span>
                    </div>
                    <h1 className="text-2xl font-bold text-white">TGNPDCL</h1>
                    <p className="gradient-text text-sm font-semibold mt-1">Disciplinary Case Management System</p>
                    <p className="text-slate-500 text-xs mt-2">Secure portal for authorized personnel only</p>
                </div>

                {/* Login card */}
                <div className="glass p-8 glow-blue">
                    <h2 className="text-lg font-semibold text-slate-200 mb-6">Sign In</h2>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="form-group">
                            <label htmlFor="username">Username</label>
                            <input
                                id="username"
                                type="text"
                                className="input-field"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Enter your username"
                                required
                                autoFocus
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="password">Password</label>
                            <input
                                id="password"
                                type="password"
                                className="input-field"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                required
                            />
                        </div>

                        {error && (
                            <div className="text-sm text-red-400 bg-red-900/20 border border-red-900/40 rounded-lg px-3 py-2">
                                ⚠ {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            id="login-btn"
                            disabled={loading}
                            className="btn-primary w-full py-2.5 text-base mt-2"
                        >
                            {loading ? '⟳ Signing in...' : 'Sign In →'}
                        </button>
                    </form>
                </div>

                {/* Demo Credentials */}
                <div className="mt-4 glass p-4">
                    <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider mb-2">Demo Credentials (Password: Admin@1234)</p>
                    <div className="grid grid-cols-2 gap-1.5">
                        {DEMO_USERS.map((u) => (
                            <button
                                key={u.username}
                                onClick={() => { setUsername(u.username); setPassword('Admin@1234'); }}
                                className="text-left text-xs px-2 py-1.5 rounded-lg bg-slate-800/60 hover:bg-slate-700/60 transition-colors"
                            >
                                <span className="text-blue-400 font-medium">{u.username}</span>
                                <span className="text-slate-500 block text-[10px]">{u.role}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
