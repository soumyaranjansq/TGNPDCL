import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import AppealCountdown from '../components/AppealCountdown';
import FileUploader from '../components/FileUploader';

export default function AppealManagement() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [caseObj, setCaseObj] = useState(null);
    const [appealData, setAppealData] = useState(null);

    // File appeal state
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Decision state
    const [decision, setDecision] = useState('');
    const [orderFile, setOrderFile] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [cRes, aRes] = await Promise.all([
                    api.get(`/complaints/${id}`),
                    api.get(`/appeals/${id}`).catch(() => ({ data: null }))
                ]);
                setCaseObj(cRes.data);
                setAppealData(aRes.data);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [id]);

    const handleFileAppeal = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const formData = new FormData();
            formData.append('employee_id_str', user.username.replace('_user', '').toUpperCase() === 'EMPLOYEE' ? 'EMP001' : user.username);
            if (file) formData.append('document', file);

            await api.post(`/appeals/${id}`, formData);
            window.location.reload();
        } catch (err) {
            alert('Failed to file appeal: ' + err.response?.data?.detail);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDecision = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const formData = new FormData();
            formData.append('decision', decision);
            if (orderFile) formData.append('modified_order', orderFile);

            await api.post(`/appeals/${id}/decision`, formData);
            navigate(`/cases/${id}`);
        } catch (err) {
            alert('Failed to record decision: ' + err.response?.data?.detail);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return null;

    return (
        <div className="max-w-4xl mx-auto animate-fade-in">
            <div className="page-header relative flex justify-between items-start">
                <div>
                    <button onClick={() => navigate(-1)} className="absolute -left-12 top-0.5 w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center hover:bg-slate-700">←</button>
                    <h1 className="page-title">Appeal Management</h1>
                    <p className="page-subtitle">Case {caseObj?.file_number}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1">
                    <AppealCountdown
                        windowExpiresAt={appealData?.window_expires_at || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString()}
                        appealDate={appealData?.appeal_date}
                    />
                </div>

                <div className="md:col-span-2 space-y-6">
                    {(!appealData || appealData.id === null) && user?.role === 'employee' && (
                        <div className="glass p-6">
                            <h3 className="text-lg font-semibold text-white mb-4">File an Appeal</h3>
                            <form onSubmit={handleFileAppeal} className="space-y-4">
                                <FileUploader label="Upload Appeal Petition (PDF)" accept=".pdf" onFileSelect={setFile} />
                                <button type="submit" className="btn-primary w-full" disabled={submitting || !file || !appealData}>
                                    {submitting ? 'Filing Appeal...' : (appealData ? 'Submit Appeal' : 'Awaiting Final Order')}
                                </button>
                            </form>
                        </div>
                    )}

                    {appealData && appealData.id !== null && (
                        <div className="glass p-6">
                            <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 border-b border-slate-700 pb-2">Appeal Details</h3>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div>
                                    <label className="text-xs text-slate-500 uppercase">Filed On</label>
                                    <p className="text-sm font-medium text-slate-200">{new Date(appealData.appeal_date).toLocaleDateString()}</p>
                                </div>
                                <div>
                                    <label className="text-xs text-slate-500 uppercase">Current Status</label>
                                    <p className="text-sm font-medium text-blue-400 capitalize">{appealData.authority_decision}</p>
                                </div>
                            </div>

                            {appealData.authority_decision === 'pending' && user?.role !== 'employee' && (
                                <div className="mt-6 pt-6 border-t border-slate-800">
                                    <h4 className="text-sm font-semibold text-white mb-4">Record Decision</h4>
                                    <form onSubmit={handleDecision} className="space-y-4">
                                        <div className="grid grid-cols-2 gap-3">
                                            <button type="button" onClick={() => setDecision('accept')}
                                                className={`py-2 rounded-lg border font-medium ${decision === 'accept' ? 'bg-emerald-900/30 border-emerald-500 text-emerald-400' : 'bg-slate-800 border-slate-700'}`}>
                                                Accept (Modify Order)
                                            </button>
                                            <button type="button" onClick={() => setDecision('reject')}
                                                className={`py-2 rounded-lg border font-medium ${decision === 'reject' ? 'bg-red-900/30 border-red-500 text-red-400' : 'bg-slate-800 border-slate-700'}`}>
                                                Reject (Confirm Order)
                                            </button>
                                        </div>
                                        {decision === 'accept' && (
                                            <div className="animate-slide-in">
                                                <FileUploader label="Upload Modified Order" onFileSelect={setOrderFile} />
                                            </div>
                                        )}
                                        <button type="submit" disabled={!decision || submitting} className="btn-primary w-full mt-2">
                                            Submit Decision
                                        </button>
                                    </form>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
