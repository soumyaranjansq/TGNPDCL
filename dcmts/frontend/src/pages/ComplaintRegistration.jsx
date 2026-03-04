import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import FileUploader from '../components/FileUploader';

const CIRCLES = ['HQ', 'CIRCLE-1', 'CIRCLE-2', 'CIRCLE-3', 'VIGILANCE'];

export default function ComplaintRegistration() {
    const [employees, setEmployees] = useState('');
    const [circleId, setCircleId] = useState('HQ');
    const [details, setDetails] = useState('');
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);

        try {
            const formData = new FormData();
            formData.append('employee_ids', employees);
            formData.append('circle_id', circleId);
            formData.append('complaint_details', details);
            if (file) formData.append('document', file);

            const res = await api.post('/complaints/register', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            setSuccess(`Complaint registered successfully! File Number: ${res.data.file_number}`);
            if (res.data.employees_not_found?.length > 0) {
                setError(`Warning: Employees not found: ${res.data.employees_not_found.join(', ')}`);
            }

            // Reset form
            setEmployees('');
            setDetails('');
            setFile(null);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to register complaint');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="animate-fade-in max-w-3xl mx-auto">
            <div className="page-header">
                <h1 className="page-title">Register New Complaint</h1>
                <p className="page-subtitle">Initiate a new disciplinary case against one or more employees.</p>
            </div>

            <div className="glass p-6">
                {success && (
                    <div className="mb-6 p-4 rounded-xl bg-emerald-900/20 border border-emerald-900/50 text-emerald-400">
                        <div className="font-semibold text-lg flex items-center gap-2"><span>✅</span> Success</div>
                        <div className="mt-1">{success}</div>
                        <button
                            onClick={() => navigate('/complaints')}
                            className="mt-3 text-sm font-medium hover:underline text-emerald-300"
                        >
                            View all cases →
                        </button>
                    </div>
                )}

                {error && (
                    <div className="mb-6 p-4 rounded-xl bg-red-900/20 border border-red-900/50 text-red-400">
                        <div className="font-semibold flex items-center gap-2"><span>⚠</span> Warning/Error</div>
                        <div className="mt-1 text-sm">{error}</div>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="form-group">
                            <label>Employee IDs (Comma separated)</label>
                            <input
                                type="text"
                                className="input-field"
                                value={employees}
                                onChange={(e) => setEmployees(e.target.value)}
                                placeholder="e.g. EMP001, EMP002"
                                required
                            />
                            <p className="text-[10px] text-slate-500 mt-1">For testing, use EMP001</p>
                        </div>

                        <div className="form-group">
                            <label>Circle / Location</label>
                            <select
                                className="select-field"
                                value={circleId}
                                onChange={(e) => setCircleId(e.target.value)}
                                required
                            >
                                {CIRCLES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Complaint Details</label>
                        <textarea
                            className="input-field min-h-[120px] resize-y"
                            value={details}
                            onChange={(e) => setDetails(e.target.value)}
                            placeholder="Describe the nature of the complaint, allegations, and background..."
                            required
                        />
                    </div>

                    <div className="form-group">
                        <FileUploader
                            label="Supporting Documents (Optional)"
                            accept=".pdf,.doc,.docx"
                            onFileSelect={setFile}
                        />
                    </div>

                    <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                        <button type="button" className="btn-outline" onClick={() => navigate('/dashboard')}>
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary" disabled={loading}>
                            {loading ? 'Registering...' : 'Register Complaint'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
