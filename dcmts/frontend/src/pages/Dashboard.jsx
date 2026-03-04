import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';

const PIE_COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6'];

function StatCard({ label, value, icon, color = '#3b82f6', sub }) {
    return (
        <div className="stat-card group">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">{label}</p>
                    <p className="text-3xl font-bold mt-1" style={{ color }}>{value ?? '—'}</p>
                    {sub && <p className="text-xs text-slate-600 mt-1">{sub}</p>}
                </div>
                <div className="text-2xl opacity-70">{icon}</div>
            </div>
        </div>
    );
}

export default function Dashboard() {
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchDash = async () => {
            try {
                let url = '/dashboard/cmd';
                if (user?.role === 'circle_head' && user?.circleId) url = `/dashboard/circle/${user.circleId}`;
                else if (user?.role === 'employee') url = '/dashboard/employee';
                else if (user?.role === 'controlling_officer' && user?.circleId) url = `/dashboard/circle/${user.circleId}`;
                const res = await api.get(url);
                setData(res.data);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        fetchDash();
    }, [user]);

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <div className="text-slate-500 animate-pulse">Loading dashboard...</div>
        </div>
    );

    const isEmployee = user?.role === 'employee';

    return (
        <div className="animate-fade-in">
            <div className="page-header flex items-center justify-between">
                <div>
                    <h1 className="page-title">Welcome, {user?.fullName?.split(' ')[0] || user?.username}</h1>
                    <p className="page-subtitle">
                        {user?.role === 'cmd' ? 'Full System Overview — All Circles' :
                            user?.role === 'employee' ? 'Your disciplinary case status' :
                                `Dashboard — ${user?.circleId || 'All Circles'}`}
                    </p>
                </div>
                {!isEmployee && user?.role !== 'cmd' && (
                    <button className="btn-primary" onClick={() => navigate('/complaints/new')}>
                        ➕ Register Case
                    </button>
                )}
            </div>

            {/* Stats row */}
            {!isEmployee && data && (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4 mb-6">
                        <StatCard label="Total Cases" value={data.total} icon="📁" color="#60a5fa" />
                        <StatCard label="Active" value={data.active} icon="⚡" color="#fbbf24" />
                        <StatCard label="Minor Cases" value={data.minor} icon="📌" color="#34d399" />
                        <StatCard label="Major Cases" value={data.major} icon="🔴" color="#f87171" />
                        <StatCard label="Appeals Pending" value={data.pending_appeals} icon="⚖️" color="#a78bfa" />
                        <StatCard label="Closed" value={data.closed} icon="✅" color="#6ee7b7" />
                    </div>

                    {/* Charts */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                        {data.circles && (
                            <div className="glass p-5">
                                <h3 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">Circle-Wise Case Distribution</h3>
                                <ResponsiveContainer width="100%" height={200}>
                                    <BarChart data={data.circles} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                                        <XAxis dataKey="circle_id" tick={{ fill: '#64748b', fontSize: 11 }} />
                                        <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                                        <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f1f5f9' }} />
                                        <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        )}

                        {data.status_breakdown && (
                            <div className="glass p-5">
                                <h3 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">Status Breakdown</h3>
                                <ResponsiveContainer width="100%" height={200}>
                                    <PieChart>
                                        <Pie data={data.status_breakdown} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={70} label={({ name, value }) => `${value}`}>
                                            {data.status_breakdown.map((_, i) => (
                                                <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f1f5f9', fontSize: '11px' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* Recent / My cases table */}
            <div className="glass p-0 overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
                        {isEmployee ? '📂 My Cases' : '📋 Recent Cases'}
                    </h3>
                    <button className="btn-outline text-xs" onClick={() => navigate('/complaints')}>View All →</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>File No.</th>
                                <th>Status</th>
                                <th>Gravity</th>
                                {!isEmployee && <th>Circle</th>}
                                <th>Stage</th>
                                <th>Date</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {(isEmployee ? data?.cases : data?.recent_cases)?.map?.((c) => (
                                <tr key={c.id} className="cursor-pointer" onClick={() => navigate(`/cases/${c.id}`)}>
                                    <td><span className="font-mono text-blue-400 text-xs">{c.file_number}</span></td>
                                    <td>
                                        <span className={`px-2 py-0.5 rounded-full text-xs ${c.status?.includes('Closed') ? 'status-closed' :
                                            c.status?.includes('Appeal') ? 'status-appeal' :
                                                c.status?.includes('Registered') ? 'status-registered' :
                                                    'status-default'
                                            }`}>{c.status}</span>
                                    </td>
                                    <td>
                                        {c.gravity && (
                                            <span className={`text-xs font-medium ${c.gravity === 'major' ? 'text-red-400' : 'text-amber-400'}`}>
                                                {c.gravity?.toUpperCase()}
                                            </span>
                                        )}
                                    </td>
                                    {!isEmployee && <td className="text-xs">{c.circle_id || '—'}</td>}
                                    <td className="text-xs text-slate-400 max-w-32 truncate">{c.current_stage}</td>
                                    <td className="text-xs text-slate-500">{c.created_at ? new Date(c.created_at).toLocaleDateString('en-IN') : '—'}</td>
                                    <td><span className="text-blue-400 text-xs">→</span></td>
                                </tr>
                            ))}
                            {((!isEmployee && !data?.recent_cases?.length) || (isEmployee && !data?.cases?.length)) && (
                                <tr><td colSpan="7" className="text-center text-slate-500 py-8">No cases found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
