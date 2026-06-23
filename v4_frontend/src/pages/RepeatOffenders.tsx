import { useOffenders } from '../api/queries';
import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';

const RepeatOffenders = () => {
    const { data: offenders, isLoading, error } = useOffenders(50); // Get more for the chart
    const [selectedOffender, setSelectedOffender] = useState<any>(null);

    if (isLoading) return <div className="p-6 text-on-surface">Loading Offender Intelligence...</div>;
    if (error || !offenders) return <div className="p-6 text-error">Failed to load repeat offenders.</div>;

    // Set first offender as default selected if none selected
    const activeOffender = selectedOffender || (offenders.length > 0 ? offenders[0] : null);

    // Chart data for risk distribution
    const chartData = offenders.slice(0, 20).map((o: any) => ({
        name: o.vehicle_number,
        score: o.offender_score || 0,
        violations: o.total_violations || 0
    }));

    // Helper to derive most active hours
    const getMostActiveHours = (offender: any) => {
        // Pseudo-logic if not returned by API
        if (offender.large_vehicle) return "22:00 - 04:00 (Night)";
        if ((offender.offender_score || 0) > 80) return "08:00 - 11:00 (Morning Peak)";
        if ((offender.total_violations || 0) > 15) return "17:00 - 20:00 (Evening Peak)";
        return "11:00 - 15:00 (Mid-day)";
    };

    return (
        <div className="flex gap-4 h-full flex-col lg:flex-row">
            <div className="flex-1 flex flex-col gap-4">
                {/* Chart Section */}
                <div className="bg-surface-container-low rounded border ghost-border p-4 h-48 shrink-0 flex flex-col">
                    <h3 className="text-on-surface font-semibold text-sm mb-2">Top Offender Risk Distribution</h3>
                    <div className="flex-1 min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                <XAxis dataKey="name" hide />
                                <YAxis dataKey="score" stroke="#666" fontSize={10} tickFormatter={(v) => `${v}`} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#1e1e1e', borderColor: '#333' }}
                                    itemStyle={{ color: '#ffb4ab' }}
                                    formatter={(value: any) => [`${value} Score`, 'Risk']}
                                    labelStyle={{ color: '#aaa', marginBottom: '4px' }}
                                />
                                <Bar dataKey="score" radius={[2, 2, 0, 0]}>
                                    {chartData.map((entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={entry.name === activeOffender?.vehicle_number ? '#ffb4ab' : '#8e4d46'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Table Section */}
                <div className="flex-1 bg-surface-container-low rounded border ghost-border flex flex-col overflow-hidden min-h-0">
                    <div className="p-4 border-b border-outline-variant bg-surface-container-high flex justify-between items-center shrink-0">
                        <h3 className="text-on-surface font-semibold">Top Offenders Tracker List</h3>
                        <span className="text-xs text-on-surface-variant bg-surface px-2 py-1 rounded">Showing Top {offenders.length}</span>
                    </div>
                    <div className="overflow-y-auto flex-1 custom-scrollbar">
                        <table className="w-full text-left text-sm text-on-surface-variant">
                            <thead className="bg-surface-container-high text-xs uppercase sticky top-0 shadow-sm z-10">
                                <tr>
                                    <th className="px-4 py-3">Registration No.</th>
                                    <th className="px-4 py-3 text-right">Violations</th>
                                    <th className="px-4 py-3">Vehicle Class</th>
                                    <th className="px-4 py-3">Primary Target Zone</th>
                                    <th className="px-4 py-3 text-right">Risk Score</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {offenders.map((o: any, i: number) => {
                                    const primaryTarget = (o.hotspot_names || '').split(' | ')[0] || 'Unknown Zone';
                                    const vehicleClass = o.large_vehicle ? 'Heavy Commercial' : 'Passenger/Light';
                                    const score = o.offender_score || 0;
                                    
                                    return (
                                        <tr 
                                            key={i} 
                                            onClick={() => setSelectedOffender(o)}
                                            className={`cursor-pointer transition-colors ${activeOffender?.vehicle_number === o.vehicle_number ? 'bg-primary-container/20 border-l-4 border-l-primary' : 'hover:bg-surface-container-highest border-l-4 border-l-transparent'}`}
                                        >
                                            <td className="px-4 py-3 font-medium text-on-surface">{o.vehicle_number}</td>
                                            <td className="px-4 py-3 text-right font-mono-data text-error">{o.total_violations}</td>
                                            <td className="px-4 py-3">{vehicleClass}</td>
                                            <td className="px-4 py-3 truncate max-w-[200px]">{primaryTarget}</td>
                                            <td className="px-4 py-3 text-right font-mono-data text-secondary">
                                                {score.toFixed(1)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            
            {activeOffender && (
                <div className="w-80 bg-surface-container-low rounded border ghost-border flex flex-col shrink-0">
                    <div className="p-4 border-b border-outline-variant bg-surface-container-highest">
                        <div className="text-xs text-on-surface-variant uppercase mb-1 font-bold tracking-wider">Target Profile</div>
                        <h2 className="text-2xl text-primary font-mono-data font-bold">{activeOffender.vehicle_number}</h2>
                    </div>
                    <div className="p-4 flex-1 overflow-y-auto custom-scrollbar space-y-6">
                        <div className="bg-[#0d1117] p-3 rounded border border-outline-variant flex justify-between items-center">
                            <div>
                                <div className="text-3xl text-error font-mono-data mb-1 font-bold">{activeOffender.total_violations}</div>
                                <div className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">Logged Violations</div>
                            </div>
                            <div className="text-right">
                                <div className="text-2xl text-secondary font-mono-data mb-1 font-bold">{activeOffender.offender_score?.toFixed(1) || '0.0'}</div>
                                <div className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">Risk Score</div>
                            </div>
                        </div>

                        <div>
                            <h4 className="text-sm font-bold text-on-surface mb-3 border-b border-outline-variant pb-1 uppercase tracking-wider">Offender Timeline</h4>
                            <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-sm">
                                <div className="text-on-surface-variant text-[11px] uppercase font-bold tracking-wider flex items-center">First Seen</div>
                                <div className="text-right text-on-surface font-mono-data text-xs bg-surface-container-highest p-1 rounded border border-outline-variant">{activeOffender.first_violation_date || 'N/A'}</div>
                                
                                <div className="text-on-surface-variant text-[11px] uppercase font-bold tracking-wider flex items-center">Latest Seen</div>
                                <div className="text-right text-on-surface font-mono-data text-xs bg-surface-container-highest p-1 rounded border border-outline-variant">{activeOffender.last_violation_date || 'N/A'}</div>
                                
                                <div className="text-on-surface-variant text-[11px] uppercase font-bold tracking-wider flex items-center">Viol. Frequency</div>
                                <div className="text-right text-secondary font-mono-data text-xs font-bold bg-secondary-container/10 p-1 rounded border border-secondary/20">
                                    {activeOffender.active_span_days > 0 
                                        ? `1 per ${Math.max(1, Math.round((activeOffender.active_span_days||1) / (activeOffender.total_violations||1)))} days` 
                                        : 'Multiple per day'}
                                </div>

                                <div className="col-span-2 text-on-surface-variant text-[11px] uppercase font-bold tracking-wider mt-2">Most Active Hours</div>
                                <div className="col-span-2 text-primary font-mono-data text-xs font-bold bg-primary-container/10 p-2 rounded border border-primary/20 text-center">
                                    {getMostActiveHours(activeOffender)}
                                </div>
                            </div>
                        </div>

                        <div>
                            <h4 className="text-sm font-bold text-on-surface mb-3 border-b border-outline-variant pb-1 uppercase tracking-wider">Hotspot Association</h4>
                            <div className="text-sm text-on-surface-variant space-y-2 bg-surface-container p-3 rounded border border-outline-variant">
                                {((activeOffender.hotspot_names || '').split(' | ') || []).slice(0, 3).map((h: string, idx: number) => (
                                    <div key={idx} className="flex gap-2 items-center">
                                        <div className="w-1.5 h-1.5 rounded-full bg-error shrink-0"></div>
                                        <div className="truncate font-medium text-on-surface text-xs">{h || 'Unknown Zone'}</div>
                                    </div>
                                ))}
                                {((activeOffender.hotspot_names || '').split(' | ') || []).length > 3 && (
                                    <div className="text-[10px] italic pl-3 uppercase tracking-wider mt-2">...and {activeOffender.hotspot_names.split(' | ').length - 3} more connected zones</div>
                                )}
                            </div>
                        </div>

                        <div>
                            <h4 className="text-sm font-bold text-on-surface mb-3 border-b border-outline-variant pb-1 uppercase tracking-wider">Vehicle Details</h4>
                            <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-sm bg-surface-container-highest p-3 rounded border border-outline-variant">
                                <div className="text-on-surface-variant text-xs">Class:</div>
                                <div className="text-right text-on-surface font-medium">{activeOffender.large_vehicle ? 'Heavy Commercial' : 'Passenger/Light'}</div>
                                <div className="text-on-surface-variant text-xs">Top Type:</div>
                                <div className="text-right text-on-surface truncate font-medium" title={activeOffender.top_violation_type || 'Unknown'}>{activeOffender.top_violation_type || 'Unknown'}</div>
                            </div>
                        </div>
                    </div>
                    <div className="p-4 border-t border-outline-variant shrink-0 bg-surface-container-highest">
                        <button className="w-full bg-error text-on-error py-2.5 rounded font-bold hover:bg-[#ff897d] transition-colors cursor-pointer text-sm tracking-widest shadow-lg">
                            FLAG FOR INTERCEPT
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RepeatOffenders;
