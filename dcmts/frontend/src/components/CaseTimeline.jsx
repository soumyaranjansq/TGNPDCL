const STAGES = [
    { key: 'Registered', label: 'Registered', color: '#3b82f6' },
    { key: 'Under Enquiry', label: 'Under Enquiry', color: '#f59e0b' },
    { key: 'Awaiting DA Decision', label: 'Awaiting DA', color: '#f59e0b' },
    { key: 'Charge Memo Issued', label: 'Charge Memo', color: '#f59e0b' },
    { key: 'Show Cause Issued', label: 'Show Cause', color: '#f59e0b' },
    { key: 'Awaiting Response', label: 'Awaiting Response', color: '#8b5cf6' },
    { key: 'Reminder 1 Issued', label: 'Reminder 1', color: '#ef4444' },
    { key: 'Reminder 2 Issued', label: 'Reminder 2', color: '#ef4444' },
    { key: 'Final Opportunity Issued', label: 'Final Opportunity', color: '#dc2626' },
    { key: 'Under Concurrence Committee Review', label: 'Concurrence Review', color: '#7c3aed' },
    { key: 'Final Order Issued', label: 'Final Order', color: '#6d28d9' },
    { key: 'Final Order Served', label: 'Order Served', color: '#5b21b6' },
    { key: 'Appeal Pending', label: 'Appeal Filed', color: '#0284c7' },
    { key: 'Closed', label: 'Closed', color: '#10b981' },
];

function getStageIndex(currentStage) {
    if (!currentStage) return 0;
    const lower = currentStage.toLowerCase();
    const found = STAGES.findIndex(s =>
        lower.includes(s.key.toLowerCase()) || s.key.toLowerCase().includes(lower.split(' ')[0])
    );
    return found >= 0 ? found : 0;
}

export default function CaseTimeline({ currentStage, notices = [], status }) {
    const activeIndex = getStageIndex(currentStage || status || '');

    return (
        <div className="glass p-5 mt-4">
            <h3 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">📈 Case Timeline</h3>
            <div className="relative">
                {/* Vertical line */}
                <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-slate-700" />

                <div className="space-y-0">
                    {STAGES.map((stage, idx) => {
                        const isPast = idx < activeIndex;
                        const isActive = idx === activeIndex;
                        const isFuture = idx > activeIndex;

                        return (
                            <div key={stage.key} className="flex items-start gap-4 py-2 relative animate-fade-in"
                                style={{ animationDelay: `${idx * 0.03}s` }}>
                                {/* Dot */}
                                <div className="relative z-10 flex-shrink-0">
                                    {isActive ? (
                                        <div className="relative w-8 h-8 flex items-center justify-center">
                                            <div className="absolute inset-0 rounded-full animate-ping opacity-30"
                                                style={{ backgroundColor: stage.color }} />
                                            <div className="w-4 h-4 rounded-full border-2 border-white"
                                                style={{ backgroundColor: stage.color }} />
                                        </div>
                                    ) : (
                                        <div className="w-8 h-8 flex items-center justify-center">
                                            <div className={`w-3 h-3 rounded-full ${isPast ? '' : 'border'}`}
                                                style={{
                                                    backgroundColor: isPast ? stage.color : 'transparent',
                                                    borderColor: isFuture ? '#475569' : stage.color,
                                                }} />
                                        </div>
                                    )}
                                </div>

                                {/* Label */}
                                <div className={`flex-1 pb-1 ${isFuture ? 'opacity-30' : ''}`}>
                                    <p className={`text-sm font-medium transition-colors ${isActive ? 'text-white' : isPast ? 'text-slate-400' : 'text-slate-600'
                                        }`}>
                                        {stage.label}
                                    </p>
                                    {isActive && (
                                        <span className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                                            style={{ backgroundColor: `${stage.color}22`, color: stage.color }}>
                                            Current Stage
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {notices.length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-700">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Notices Issued</p>
                    <div className="space-y-1.5">
                        {notices.map((n, i) => (
                            <div key={i} className="flex items-center justify-between text-xs">
                                <span className="text-slate-400">{n.type?.replace(/_/g, ' ').toUpperCase()}</span>
                                <div className="flex items-center gap-2">
                                    {n.issue_date && <span className="text-slate-500">{new Date(n.issue_date).toLocaleDateString('en-IN')}</span>}
                                    <span className={`px-1.5 py-0.5 rounded text-[10px] ${n.acknowledged ? 'bg-green-900/30 text-green-400' : 'bg-yellow-900/30 text-yellow-400'}`}>
                                        {n.acknowledged ? '✓ Ack' : 'Pending'}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
