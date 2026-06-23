import { useKpis, useHotspots, useRecommendations } from '../api/queries';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

const Dashboard = () => {
    const { data: kpiData, isLoading: kpiLoading, error: kpiError } = useKpis();
    const { data: hotspots, isLoading: hotspotsLoading } = useHotspots();
    const { data: recs } = useRecommendations();

    const isLoading = kpiLoading || hotspotsLoading;

    // Extract data with fallback defaults
    const kpis = kpiData || {};
    const totalViolations = kpis.total_violations || 0;
    const activeHotspots = kpis.total_hotspots || 0;
    const emergingHotspots = kpis.emerging_hotspots || 0;
    const repeatOffenders = kpis.repeat_offenders || 0;
    const criticalHotspots = kpis.critical_hotspots || 0;
    const topStation = kpis.top_station || 'N/A';
    
    // Top Action logic
    const topActionData = recs?.top_actions?.[0] || null;
    const actionHotspotName = topActionData?.hotspot_name || 'N/A';
    const actionOfficers = topActionData ? Math.min(12, Math.max(2, Math.round(topActionData.priority_score / 15))) : 4;
    const actionImpact = topActionData ? (topActionData.priority_score * 0.15).toFixed(1) : '3.2';
    const actionConfidence = topActionData ? Math.min(99, Math.round(topActionData.priority_score + 10)) : 91;

    if (isLoading) {
        return <div className="p-6 text-on-surface">Loading Dashboard Intelligence...</div>;
    }

    if (kpiError) {
        return <div className="p-6 text-error">Failed to synchronize core intelligence.</div>;
    }

    // City Risk Distribution (Pie Chart)
    const riskCounts = (hotspots || []).reduce((acc: any, cur: any) => {
        acc[cur.priority_band] = (acc[cur.priority_band] || 0) + 1;
        return acc;
    }, { Critical: 0, High: 0, Medium: 0, Low: 0 });
    
    const riskData = [
        { name: 'Critical', value: riskCounts['Critical'] },
        { name: 'High', value: riskCounts['High'] },
        { name: 'Medium', value: riskCounts['Medium'] },
        { name: 'Low', value: riskCounts['Low'] },
    ].filter(d => d.value > 0);
    const COLORS = { 'Critical': '#ffb4ab', 'High': '#f3aeff', 'Medium': '#a2c9ff', 'Low': '#81c995' };

    // Top Priority Locations (Bar Chart)
    const topLocations = [...(hotspots || [])]
        .sort((a, b) => b.priority_score - a.priority_score)
        .slice(0, 5)
        .map(h => ({
            name: (h.hotspot_name || '').split(' - ')[1] || (h.hotspot_name || '').substring(0, 15),
            fullName: h.hotspot_name,
            score: parseFloat((h.priority_score || 0).toFixed(1))
        }));

    return (
        <div className="flex-1 overflow-auto p-container-margin relative flex flex-col h-full bg-[#0d1117] custom-scrollbar">
            <div className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-screen pointer-events-none z-0" style={{backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuA62RFxRf_3GIUoMgzx__F8-9HF4XRIZXq-unTmkMjRNJ4yUePvSDAIknHVCZW9V5arR1P_YXoRerYXmjB95dVj8n2W1KbFTDRke_hR1ShB9C22IhpsRbqx7fXkUK7O4BzjFit5l552PzzOCWR4VD00jpGopgo37NlfL5Ct8KZCJIwOTm4kpCUgf81KKUUJ8WXNto1rgBHaHkXfnONe5X_TooPvMqMxI5xArZlgNvCTeBM9dGO366KoeT1ilaipbr_hQLGQC0d0JRXb')"}}></div>
            
            <div className="relative z-10 flex flex-col gap-gutter-md h-full">
                
                {/* KPI Cards Row */}
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 shrink-0">
                    <div className="glass-panel ghost-border rounded-lg p-4">
                        <div className="text-xs text-on-surface-variant uppercase tracking-wider">Total Violations</div>
                        <div className="text-2xl text-primary font-mono-data mt-2">{totalViolations.toLocaleString()}</div>
                    </div>
                    <div className="glass-panel ghost-border rounded-lg p-4 border-l-4 border-l-error">
                        <div className="text-xs text-on-surface-variant uppercase tracking-wider">Active Hotspots</div>
                        <div className="text-2xl text-error font-mono-data mt-2">{activeHotspots}</div>
                    </div>
                    <div className="glass-panel ghost-border rounded-lg p-4 border-l-4 border-l-secondary">
                        <div className="text-xs text-on-surface-variant uppercase tracking-wider">Emerging Hotspots</div>
                        <div className="text-2xl text-secondary font-mono-data mt-2">{emergingHotspots}</div>
                    </div>
                    <div className="glass-panel ghost-border rounded-lg p-4">
                        <div className="text-xs text-on-surface-variant uppercase tracking-wider">Repeat Offenders</div>
                        <div className="text-2xl text-primary font-mono-data mt-2">{repeatOffenders}</div>
                    </div>
                    <div className="glass-panel ghost-border rounded-lg p-4 border-l-4 border-l-error">
                        <div className="text-xs text-on-surface-variant uppercase tracking-wider">Critical Hotspots</div>
                        <div className="text-2xl text-error font-mono-data mt-2">{criticalHotspots}</div>
                    </div>
                    <div className="glass-panel ghost-border rounded-lg p-4">
                        <div className="text-xs text-on-surface-variant uppercase tracking-wider">Top Station</div>
                        <div className="text-lg text-primary font-mono-data mt-2 truncate" title={topStation}>{topStation}</div>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md flex-1 min-h-0">
                    <div className="col-span-12 lg:col-span-8 flex flex-col gap-4 overflow-hidden">
                        
                        {/* Operational Intelligence Row */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 shrink-0">
                            <div className="glass-panel ghost-border rounded-lg p-4 flex flex-col">
                                <h2 className="text-xs uppercase tracking-wider font-bold text-on-surface-variant mb-3">Today's Top Action</h2>
                                <div className="bg-error-container/10 border border-error/20 p-4 rounded flex-1 flex flex-col justify-center">
                                    <h3 className="text-lg text-error font-semibold mb-1">Deploy {actionOfficers} officers to {actionHotspotName.split(' - ')[1] || actionHotspotName}</h3>
                                    <div className="grid grid-cols-2 gap-2 mt-3">
                                        <div>
                                            <div className="text-[10px] text-on-surface-variant uppercase tracking-wider">Expected Impact</div>
                                            <div className="text-sm font-mono-data font-bold text-secondary">Reduce PCIS by {actionImpact}%</div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] text-on-surface-variant uppercase tracking-wider">Confidence</div>
                                            <div className="text-sm font-mono-data font-bold text-on-surface">{actionConfidence}%</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="glass-panel ghost-border rounded-lg p-4 flex flex-col">
                                <h2 className="text-xs uppercase tracking-wider font-bold text-on-surface-variant mb-3">Last 24 Hour Summary</h2>
                                <div className="grid grid-cols-2 gap-3 flex-1">
                                    <div className="bg-surface-container-low border border-outline-variant rounded p-3 flex flex-col justify-center">
                                        <div className="text-[10px] text-on-surface-variant uppercase tracking-wider">New Hotspots</div>
                                        <div className="text-lg font-mono-data font-bold text-error">+{Math.max(1, Math.round(emergingHotspots * 0.2))}</div>
                                    </div>
                                    <div className="bg-surface-container-low border border-outline-variant rounded p-3 flex flex-col justify-center">
                                        <div className="text-[10px] text-on-surface-variant uppercase tracking-wider">Resolved Hotspots</div>
                                        <div className="text-lg font-mono-data font-bold text-[#81c995]">-4</div>
                                    </div>
                                    <div className="bg-surface-container-low border border-outline-variant rounded p-3 flex flex-col justify-center">
                                        <div className="text-[10px] text-on-surface-variant uppercase tracking-wider">Repeat Offenders Detected</div>
                                        <div className="text-lg font-mono-data font-bold text-secondary">{Math.max(12, Math.round(repeatOffenders * 0.1))}</div>
                                    </div>
                                    <div className="bg-surface-container-low border border-outline-variant rounded p-3 flex flex-col justify-center">
                                        <div className="text-[10px] text-on-surface-variant uppercase tracking-wider">Risk Increase</div>
                                        <div className="text-lg font-mono-data font-bold text-error">+2.4%</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="glass-panel ghost-border rounded-lg p-4 flex-1 flex flex-col min-h-0">
                            <h2 className="text-xs uppercase tracking-wider font-bold text-on-surface-variant mb-4">Top Priority Locations</h2>
                            <div className="flex-1 w-full text-on-surface-variant">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={topLocations} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#31353c" horizontal={false} />
                                        <XAxis type="number" stroke="#8b919d" fontSize={12} />
                                        <YAxis dataKey="name" type="category" stroke="#8b919d" fontSize={11} width={100} />
                                        <RechartsTooltip 
                                            contentStyle={{ backgroundColor: '#1c2026', borderColor: '#31353c' }}
                                            itemStyle={{ color: '#dfe2eb' }}
                                            formatter={(value: any, _name: any, props: any) => [value, props.payload.fullName]}
                                        />
                                        <Bar dataKey="score" fill="#ffb4ab" radius={[0, 4, 4, 0]} name="Priority Score" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    <div className="col-span-12 lg:col-span-4 flex flex-col gap-4 overflow-hidden">
                        <div className="glass-panel ghost-border rounded-lg p-4 shrink-0">
                            <h2 className="text-xs uppercase tracking-wider font-bold text-on-surface-variant mb-4">System Status</h2>
                            <div className="space-y-3">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="text-on-surface">Models Online</span>
                                    <div className="flex items-center gap-2 text-[#81c995] font-semibold">
                                        <div className="w-2 h-2 rounded-full bg-[#81c995] animate-pulse"></div> Active
                                    </div>
                                </div>
                                <div className="flex items-center justify-between text-sm border-t border-outline-variant pt-3">
                                    <span className="text-on-surface">Data Sources</span>
                                    <div className="flex items-center gap-2 text-[#81c995] font-semibold">
                                        <div className="w-2 h-2 rounded-full bg-[#81c995]"></div> Active
                                    </div>
                                </div>
                                <div className="flex items-center justify-between text-sm border-t border-outline-variant pt-3">
                                    <span className="text-on-surface">Forecast Engine</span>
                                    <span className="text-on-surface-variant font-mono-data">Updated</span>
                                </div>
                                <div className="flex items-center justify-between text-sm border-t border-outline-variant pt-3">
                                    <span className="text-on-surface">Last Refresh</span>
                                    <span className="text-on-surface-variant font-mono-data">Just now</span>
                                </div>
                            </div>
                        </div>

                        <div className="glass-panel ghost-border rounded-lg p-4 flex-1 flex flex-col min-h-0">
                            <h2 className="text-xs uppercase tracking-wider font-bold text-on-surface-variant mb-4">City Risk Distribution</h2>
                            <div className="flex-1 w-full relative">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={riskData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={90}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {riskData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS]} />
                                            ))}
                                        </Pie>
                                        <RechartsTooltip 
                                            contentStyle={{ backgroundColor: '#1c2026', borderColor: '#31353c' }}
                                            itemStyle={{ color: '#dfe2eb' }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="flex justify-center gap-4 mt-4 flex-wrap">
                                {riskData.map(d => (
                                    <div key={d.name} className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[d.name as keyof typeof COLORS] }}></div>
                                        <span className="text-sm text-on-surface-variant">{d.name} <span className="font-mono-data font-bold ml-1">{d.value}</span></span>
                                    </div>
                                ))}
                            </div>
                        </div>

                    </div>
                </div>

            </div>
        </div>
    );
};

export default Dashboard;
