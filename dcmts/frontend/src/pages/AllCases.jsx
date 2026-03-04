import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';

export default function AllCases() {
    const [cases, setCases] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const fetchCases = async () => {
            try {
                const res = await api.get('/complaints/');
                setCases(res.data.cases);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        fetchCases();
    }, []);

    return (
        <div className="animate-fade-in">
            <div className="page-header flex justify-between items-center">
                <div>
                    <h1 className="page-title">
                        {user?.role === 'employee' ? 'My Disciplinary Cases' : 'All Cases'}
                    </h1>
                    <p className="page-subtitle">List of all disciplinary cases in your jurisdiction.</p>
                </div>
                {user?.role !== 'employee' && user?.role !== 'cmd' && (
                    <button onClick={() => navigate('/complaints/new')} className="btn-primary">
                        ➕ Register Case
                    </button>
                )}
            </div>

            <div className="glass overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center text-slate-500 animate-pulse">Loading cases...</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>File No.</th>
                                    <th>Status</th>
                                    <th>Gravity</th>
                                    <th>Circle</th>
                                    <th>Stage</th>
                                    <th>Registered</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {cases.map((c) => (
                                    <tr key={c.id} className="cursor-pointer" onClick={() => navigate(`/cases/${c.id}`)}>
                                        <td><span className="font-mono text-blue-400 font-medium">{c.file_number}</span></td>
                                        <td>
                                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium tracking-wide border ${c.status?.includes('Closed') ? 'bg-emerald-900/30 text-emerald-400 border-emerald-900' :
                                                c.status?.includes('Appeal') ? 'bg-violet-900/30 text-violet-400 border-violet-900' :
                                                    c.status?.includes('Registered') ? 'bg-blue-900/30 text-blue-400 border-blue-900' :
                                                        'bg-slate-800 text-slate-300 border-slate-700'
                                                }`}>
                                                {c.status}
                                            </span>
                                        </td>
                                        <td>
                                            {c.gravity && (
                                                <span className={`text-[11px] font-bold uppercase ${c.gravity === 'major' ? 'text-red-400' : 'text-amber-400'}`}>
                                                    {c.gravity}
                                                </span>
                                            )}
                                        </td>
                                        <td className="text-xs text-slate-300">{c.circle_id || '—'}</td>
                                        <td className="text-xs text-slate-400 max-w-[200px] truncate">{c.current_stage}</td>
                                        <td className="text-xs text-slate-500">{c.created_at ? new Date(c.created_at).toLocaleDateString('en-IN') : '—'}</td>
                                        <td className="text-right text-slate-500 pr-4">
                                            {user?.role === 'cmd' && c.status === 'Registered' ? (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const eoId = prompt('Enter Enquiry Officer User ID (e.g. 4 for eo_user):');
                                                        if (eoId) {
                                                            api.put(`/complaints/${c.id}/assign?enquiry_officer_id=${eoId}`)
                                                                .then(() => {
                                                                    alert('Enquiry Officer Assigned');
                                                                    window.location.reload();
                                                                })
                                                                .catch(err => alert('Failed to assign EO: ' + (err.response?.data?.detail || err.message)));
                                                        }
                                                    }}
                                                    className="btn-primary px-3 py-1 text-xs"
                                                >
                                                    Assign EO
                                                </button>
                                            ) : (
                                                '→'
                                            )}
                                        </td >
                                    </tr>
                                ))}
                                {cases.length === 0 && (
                                    <tr><td colSpan="7" className="text-center text-slate-500 py-12">No cases found in the system.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
