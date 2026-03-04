import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import FileUploader from '../components/FileUploader';

export default function DCAction() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [caseObj, setCaseObj] = useState(null);
    const [loading, setLoading] = useState(true);

    // Form state
    const [actionType, setActionType] = useState('');
    const [remarks, setRemarks] = useState('');
    const [file, setFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        api.get(`/complaints/${id}`).then(res => {
            setCaseObj(res.data);
            setLoading(false);
        });
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const formData = new FormData();
            if (remarks) formData.append('remarks', remarks);
            if (file) formData.append('document', file);

            if (actionType === 'charge_memo') {
                await api.post(`/dc/${id}/charge-memo`, formData);
            } else if (actionType === 'show_cause') {
                await api.post(`/dc/${id}/show-cause`, formData);
            } else if (actionType === 'reminder1') {
                formData.append('reminder_number', 1);
                await api.post(`/dc/${id}/reminder`, formData);
            } else if (actionType === 'reminder2') {
                formData.append('reminder_number', 2);
                await api.post(`/dc/${id}/reminder`, formData);
            } else if (actionType === 'final_opportunity') {
                formData.append('reminder_number', 3);
                await api.post(`/dc/${id}/reminder`, formData);
            } else if (actionType === 'final_order') {
                formData.append('order_type', 'concurred'); // simplifying for demo
                await api.post(`/dc/${id}/final-order`, formData);
            }

            navigate(`/cases/${id}`);
        } catch (err) {
            alert('Action failed: ' + (err.response?.data?.detail || err.message));
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return null;

    // Determine available actions based on status
    const availableActions = [];
    const status = caseObj.status;

    if (status === 'Charge Memo Issued') {
        // waiting for response, DA could issue reminders or escalate to show cause if proved
        availableActions.push({ id: 'show_cause', label: 'Issue Show Cause Notice' });
    } else if (status === 'Show Cause Issued' || status === 'Under Enquiry') {
        if (caseObj.gravity === 'minor') availableActions.push({ id: 'charge_memo', label: 'Issue Charge Memo' });
        else availableActions.push({ id: 'show_cause', label: 'Issue Show Cause Notice' });
    }

    if (status.includes('Issued') || status.includes('Response')) {
        availableActions.push({ id: 'reminder1', label: 'Issue Reminder 1' });
        availableActions.push({ id: 'reminder2', label: 'Issue Reminder 2' });
        availableActions.push({ id: 'final_opportunity', label: 'Issue Final Opportunity' });
        availableActions.push({ id: 'final_order', label: 'Issue Final Order' });
    }

    // Fallback defaults
    if (availableActions.length === 0) {
        availableActions.push(
            { id: 'charge_memo', label: 'Issue Charge Memo' },
            { id: 'show_cause', label: 'Issue Show Cause Notice' },
            { id: 'final_order', label: 'Issue Final Order' }
        );
    }

    return (
        <div className="max-w-2xl mx-auto animate-fade-in">
            <div className="page-header relative">
                <button onClick={() => navigate(-1)} className="absolute -left-12 top-0.5 w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center hover:bg-slate-700">←</button>
                <h1 className="page-title">Disciplinary Action</h1>
                <p className="page-subtitle">Issue notices and orders for {caseObj.file_number}</p>
            </div>

            <div className="glass p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="form-group">
                        <label>Select Action to Perform</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                            {availableActions.map(action => (
                                <button
                                    key={action.id}
                                    type="button"
                                    onClick={() => setActionType(action.id)}
                                    className={`py-3 px-4 rounded-lg border text-sm font-medium text-left transition-all ${actionType === action.id
                                            ? 'bg-blue-900/30 border-blue-500 text-blue-400'
                                            : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-500 hover:bg-slate-800/80'
                                        }`}
                                >
                                    <div className="flex items-center gap-2">
                                        <div className={`w-3 h-3 rounded-full border ${actionType === action.id ? 'border-blue-500 bg-blue-500' : 'border-slate-500'}`} />
                                        {action.label}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {actionType && (
                        <div className="animate-slide-in space-y-6 mt-8 pt-6 border-t border-slate-800">
                            <div className="form-group">
                                <FileUploader label="Upload Target Document (PDF)" accept=".pdf" onFileSelect={setFile} />
                            </div>

                            <div className="form-group">
                                <label>Remarks / Context (Optional)</label>
                                <textarea
                                    className="input-field min-h-[100px]"
                                    value={remarks}
                                    onChange={(e) => setRemarks(e.target.value)}
                                    placeholder="Additional remarks..."
                                />
                            </div>

                            <div className="flex justify-end gap-3">
                                <button type="button" className="btn-outline" onClick={() => navigate(-1)}>Cancel</button>
                                <button type="submit" className="btn-primary flex items-center gap-2" disabled={submitting || !file}>
                                    {submitting ? 'Processing...' : 'Issue Document →'}
                                </button>
                            </div>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
}
