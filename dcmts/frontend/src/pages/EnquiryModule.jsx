import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../hooks/useAuth';
import FileUploader from '../components/FileUploader';

export default function EnquiryModule() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [verdict, setVerdict] = useState('');
    const [gravity, setGravity] = useState('');
    const [findings, setFindings] = useState('');
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (verdict === 'proved' && !gravity) {
            alert('Must select gravity for proved cases');
            return;
        }

        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('verdict', verdict);
            if (verdict === 'proved') formData.append('gravity', gravity);
            if (findings) formData.append('findings', findings);
            if (file) formData.append('report', file);

            await api.post(`/enquiry/${id}/report`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
            navigate(`/cases/${id}`);
        } catch (err) {
            alert('Failed to submit report: ' + (err.response?.data?.detail || err.message));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-xl mx-auto animate-fade-in">
            <div className="page-header relative">
                <button onClick={() => navigate(-1)} className="absolute -left-12 top-0.5 w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center hover:bg-slate-700">←</button>
                <h1 className="page-title">Submit Enquiry Report</h1>
                <p className="page-subtitle">Record the enquiry findings and verdict for the case.</p>
            </div>

            <div className="glass p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="form-group">
                        <label>Verdict</label>
                        <div className="grid grid-cols-2 gap-3 mt-2">
                            <button type="button" onClick={() => setVerdict('proved')}
                                className={`py-3 rounded-lg border font-semibold transition-all ${verdict === 'proved' ? 'bg-red-900/30 border-red-500 text-red-400' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-500'
                                    }`}>
                                Proved
                            </button>
                            <button type="button" onClick={() => { setVerdict('not_proved'); setGravity(''); }}
                                className={`py-3 rounded-lg border font-semibold transition-all ${verdict === 'not_proved' ? 'bg-emerald-900/30 border-emerald-500 text-emerald-400' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-500'
                                    }`}>
                                Not Proved
                            </button>
                        </div>
                    </div>

                    {verdict === 'proved' && (
                        <div className="form-group animate-slide-in">
                            <label>Gravity of Offense</label>
                            <select className="select-field" value={gravity} onChange={(e) => setGravity(e.target.value)} required>
                                <option value="">Select Gravity...</option>
                                <option value="minor">Minor Penalty (Charge Memo Route)</option>
                                <option value="major">Major Penalty (Show Cause Route)</option>
                            </select>
                        </div>
                    )}

                    <div className="form-group">
                        <label>Executive Summary / Findings</label>
                        <textarea
                            className="input-field min-h-[100px]"
                            value={findings}
                            onChange={(e) => setFindings(e.target.value)}
                            placeholder="Brief summary of the enquiry findings..."
                            required
                        />
                    </div>

                    <div className="form-group">
                        <FileUploader label="Full Enquiry Report (PDF)" accept=".pdf" onFileSelect={setFile} />
                    </div>

                    <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                        <button type="submit" className="btn-primary" disabled={loading || !verdict}>
                            {loading ? 'Submitting...' : 'Submit Report →'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
