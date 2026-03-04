import { useMemo } from 'react';

const TOTAL_DAYS = 90;

export default function AppealCountdown({ windowExpiresAt, appealDate }) {
    const { daysRemaining, percent, status } = useMemo(() => {
        if (!windowExpiresAt) return { daysRemaining: TOTAL_DAYS, percent: 100, status: 'no-appeal' };
        const now = new Date();
        const expires = new Date(windowExpiresAt);
        const diffMs = expires - now;
        const daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
        const percent = Math.round((daysRemaining / TOTAL_DAYS) * 100);
        let status = 'safe';
        if (daysRemaining <= 10) status = 'critical';
        else if (daysRemaining <= 30) status = 'warning';
        return { daysRemaining, percent, status };
    }, [windowExpiresAt]);

    const colors = {
        safe: { stroke: '#10b981', glow: 'rgba(16, 185, 129, 0.3)', text: 'text-emerald-400' },
        warning: { stroke: '#f59e0b', glow: 'rgba(245, 158, 11, 0.3)', text: 'text-amber-400' },
        critical: { stroke: '#ef4444', glow: 'rgba(239, 68, 68, 0.3)', text: 'text-red-400' },
        'no-appeal': { stroke: '#64748b', glow: 'transparent', text: 'text-slate-400' },
    };

    const { stroke, glow, text } = colors[status];

    // SVG circle math
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - percent / 100);

    return (
        <div className="glass p-5 flex flex-col items-center">
            <h3 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">⏱ Appeal Window</h3>

            <div className="relative w-36 h-36">
                {/* Background glow */}
                <div className="absolute inset-4 rounded-full" style={{ boxShadow: `0 0 30px ${glow}` }} />

                <svg width="144" height="144" style={{ transform: 'rotate(-90deg)' }}>
                    {/* Track */}
                    <circle cx="72" cy="72" r={radius} fill="none" stroke="#1e293b" strokeWidth="10" />
                    {/* Progress */}
                    <circle
                        cx="72" cy="72" r={radius} fill="none"
                        stroke={stroke} strokeWidth="10"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                        style={{ transition: 'stroke-dashoffset 1s ease, stroke 0.5s ease' }}
                    />
                </svg>

                {/* Center text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-3xl font-bold ${text}`}>{daysRemaining}</span>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider">days left</span>
                </div>
            </div>

            <div className="mt-4 text-center">
                {daysRemaining === 0 ? (
                    <div className="text-sm text-red-400 font-medium">⚠ Appeal Window Expired</div>
                ) : (
                    <>
                        <div className={`text-sm font-semibold ${text}`}>
                            {status === 'critical' ? '🚨 Urgent — Days Remaining Critical' :
                                status === 'warning' ? '⚠ Appeal Window Closing Soon' :
                                    '✓ Appeal Window Open'}
                        </div>
                        {windowExpiresAt && (
                            <div className="text-[11px] text-slate-500 mt-1">
                                Expires: {new Date(windowExpiresAt).toLocaleDateString('en-IN', {
                                    day: '2-digit', month: 'short', year: 'numeric'
                                })}
                            </div>
                        )}
                    </>
                )}
                <div className="text-xs text-slate-600 mt-1">{TOTAL_DAYS}-day statutory window</div>
            </div>
        </div>
    );
}
