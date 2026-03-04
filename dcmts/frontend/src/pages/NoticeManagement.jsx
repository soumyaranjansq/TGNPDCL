import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import FileUploader from '../components/FileUploader';

export default function NoticeManagement() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [notices, setNotices] = useState([]);
    const [loading, setLoading] = useState(true);

    // Ack upload state
    const [selectedNoticeId, setSelectedNoticeId] = useState(null);
    const [proofFile, setProofFile] = useState(null);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        const fetchNotices = async () => {
            try {
                const res = await api.get(`/notices/${id}`);
                setNotices(res.data);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        fetchNotices();
    }, [id]);

    const handleAck = async (noticeId) => {
        if (!proofFile) alert("Please select a proof of acknowledgement document first.");
        setUploading(true);
        try {
            const formData = new FormData();
            if (proofFile) formData.append('proof', proofFile);

            await api.post(`/notices/${noticeId}/acknowledge`, formData);
            setProofFile(null);
            setSelectedNoticeId(null);
            // Refresh list
            const res = await api.get(`/notices/${id}`);
            setNotices(res.data);
        } catch (err) {
            alert('Failed to upload ack: ' + err.message);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto animate-fade-in">
            <div className="page-header relative">
                <button onClick={() => navigate(-1)} className="absolute -left-12 top-0.5 w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center hover:bg-slate-700">←</button>
                <h1 className="page-title">Notices & Acknowledgements</h1>
                <p className="page-subtitle">Manage issued notices and upload proof of service.</p>
            </div>

            <div className="glass overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center text-slate-500 animate-pulse">Loading notices...</div>
                ) : notices.length === 0 ? (
                    <div className="p-12 text-center text-slate-500">No notices have been issued for this case yet.</div>
                ) : (
                    <div className="divide-y divide-slate-800">
                        {notices.map(notice => (
                            <div key={notice.id} className="p-5 flex flex-col md:flex-row gap-6">
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-1">
                                        <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                                            {notice.notice_type.replace(/_/g, ' ')}
                                        </h3>
                                        {notice.acknowledgement_status ? (
                                            <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-900/30 text-emerald-400 border border-emerald-900">Acknowledged</span>
                                        ) : (
                                            <span className="px-2 py-0.5 rounded text-[10px] bg-amber-900/30 text-amber-400 border border-amber-900">Pending Ack</span>
                                        )}
                                    </div>
                                    <div className="text-xs text-slate-400 mt-2 space-y-1">
                                        <p>Issued: <span className="text-slate-200">{new Date(notice.issue_date).toLocaleDateString()}</span></p>
                                        <p>Due: <span className="text-slate-200">{new Date(notice.due_date).toLocaleDateString()}</span></p>
                                    </div>
                                    {notice.remarks && (
                                        <div className="mt-3 p-3 rounded-lg bg-slate-900/50 border border-slate-800 text-sm text-slate-300">
                                            {notice.remarks}
                                        </div>
                                    )}
                                </div>

                                <div className="w-full md:w-64 flex-shrink-0 flex flex-col justify-center border-l border-slate-800 pl-6">
                                    {notice.acknowledgement_status ? (
                                        <div className="text-center p-4 rounded-xl bg-emerald-900/10 border border-emerald-900/30">
                                            <div className="text-xl mb-1">✅</div>
                                            <div className="text-xs font-medium text-emerald-400 pt-1">Ack Proof Uploaded</div>
                                            {notice.ack_proof_filename && <div className="text-xs text-slate-500 mt-1 truncate">{notice.ack_proof_filename}</div>}
                                        </div>
                                    ) : selectedNoticeId === notice.id ? (
                                        <div className="animate-slide-in">
                                            <FileUploader label="Upload Ack Proof" onFileSelect={setProofFile} />
                                            <div className="flex gap-2 mt-3">
                                                <button className="btn-outline flex-1 py-1 px-2 text-xs" onClick={() => setSelectedNoticeId(null)}>Cancel</button>
                                                <button className="btn-primary flex-1 py-1 px-2 text-xs" disabled={uploading} onClick={() => handleAck(notice.id)}>Upload</button>
                                            </div>
                                        </div>
                                    ) : (
                                        <button onClick={() => setSelectedNoticeId(notice.id)} className="btn-outline py-2 border-slate-700 hover:border-blue-500 hover:text-blue-400 text-sm w-full">
                                            Upload Acknowledgement
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
