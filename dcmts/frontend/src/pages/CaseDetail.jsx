import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import CaseTimeline from '../components/CaseTimeline';

export default function CaseDetail() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [caseObj, setCaseObj] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchCase = async () => {
        try {
            const res = await api.get(`/complaints/${id}`);
            setCaseObj(res.data);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchCase(); }, [id]);

    if (loading) return <div className="p-8 text-center text-slate-500 animate-pulse">Loading case details...</div>;
    if (!caseObj) return <div className="p-8 text-center text-red-400">Case not found</div>;

    const handleAssignEO = async () => {
        const eoId = prompt('Enter Enquiry Officer User ID (e.g. 4 for eo_user):');
        if (!eoId) return;
        try {
            await api.put(`/complaints/${id}/assign?enquiry_officer_id=${eoId}`);
            fetchCase();
        } catch (e) {
            alert('Failed to assign EO: ' + (e.response?.data?.detail || e.message));
        }
    };

    return (
        <div className="animate-fade-in max-w-5xl mx-auto">
            <div className="flex items-center gap-4 mb-6">
                <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center hover:bg-slate-700 transition-colors">
                    ←
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
                        {caseObj.file_number}
                        {caseObj.gravity && (
                            <span className={`text-xs px-2.5 py-1 rounded-full border tracking-wide uppercase ${caseObj.gravity === 'major' ? 'border-red-900 bg-red-900/20 text-red-400' : 'border-amber-900 bg-amber-900/20 text-amber-400'
                                }`}>
                                {caseObj.gravity}
                            </span>
                        )}
                    </h1>
                    <p className="text-slate-400 text-sm mt-1">{caseObj.circle_id} • Registered on {new Date(caseObj.created_at).toLocaleDateString()}</p>
                </div>
                <div className="ml-auto flex gap-2">
                    {/* Action buttons based on role & status */}
                    {user.role === 'cmd' && caseObj.status === 'Registered' && (
                        <button onClick={handleAssignEO} className="btn-primary">Assign Enquiry Officer</button>
                    )}

                    {(user.role === 'cmd' || user.role === 'enquiry_officer') && caseObj.status === 'Under Enquiry' && (
                        <button onClick={() => navigate(`/cases/${id}/enquiry`)} className="btn-primary bg-amber-600 hover:bg-amber-500">Submit Enquiry Report</button>
                    )}

                    {(user.role === 'cmd' || user.role === 'disciplinary_authority') && (caseObj.status.includes('Issued') || caseObj.status === 'Closed - Not Proved' || caseObj.status.includes('Concurrence') || caseObj.status === 'Awaiting DA Decision') && (
                        <button onClick={() => navigate(`/cases/${id}/dc`)} className="btn-primary">DC Actions</button>
                    )}

                    {user.role === 'employee' && caseObj.status === 'Final Order Served' && (
                        <button onClick={() => navigate(`/cases/${id}/appeal`)} className="btn-primary">File Appeal</button>
                    )}

                    {(user.role === 'cmd' || user.role === 'disciplinary_authority') && caseObj.status === 'Appeal Pending' && (
                        <button onClick={() => navigate(`/cases/${id}/appeal`)} className="btn-primary">Review Appeal</button>
                    )}

                    {/* View notices shortcut for all */}
                    <button onClick={() => navigate(`/cases/${id}/notices`)} className="btn-outline">Notices & Proofs</button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div className="glass p-6">
                        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 border-b border-slate-700 pb-2">Complaint Details</h3>
                        <p className="text-slate-300 text-sm whitespace-pre-wrap leading-relaxed">{caseObj.complaint_details}</p>

                        <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-6 mb-3">Accused Employees</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {caseObj.employees.map(emp => (
                                <div key={emp.employee_id} className="p-3 rounded-lg bg-slate-800/50 border border-slate-700 flex items-center gap-3">
                                    <div className="w-10 h-10 rounded bg-blue-900/30 text-blue-400 flex items-center justify-center font-bold text-sm">
                                        {emp.name.charAt(0)}
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-slate-200">{emp.name}</div>
                                        <div className="text-xs text-slate-400">{emp.employee_id} • {emp.designation}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="glass p-6">
                        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 border-b border-slate-700 pb-2">Audit Logs</h3>
                        <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
                            {caseObj.audit_logs.map((log, idx) => (
                                <div key={idx} className="flex gap-4 text-sm relative">
                                    <div className="w-24 flex-shrink-0 text-slate-500 text-xs mt-0.5">
                                        {new Date(log.timestamp).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}<br />
                                        {new Date(log.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                    <div className="flex-1 pb-4 border-b border-slate-800/50 relative">
                                        <div className="font-medium text-blue-400">{log.action}</div>
                                        <div className="text-xs text-slate-400 mt-1 flex gap-2">
                                            <span className="bg-slate-800 px-1.5 py-0.5 rounded">{log.role}</span>
                                            {log.details && <span>{log.details}</span>}
                                        </div>
                                    </div>
                                    {/* Timeline dot */}
                                    <div className="absolute left-24 -ml-2 top-1.5 w-1.5 h-1.5 rounded-full bg-slate-600" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-1">
                    <CaseTimeline currentStage={caseObj.current_stage} status={caseObj.status} notices={caseObj.notices} />
                </div>
            </div>
        </div>
    );
}
