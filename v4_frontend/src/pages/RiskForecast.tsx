import { useEmerging } from '../api/queries';
import { Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, Legend } from 'recharts';

const RiskForecast = () => {
    const { data: emerging, isLoading: emergingLoading } = useEmerging();

    if (emergingLoading) return <div className="p-6 text-on-surface">Loading Risk Forecasting Model...</div>;
    if (!emerging) return <div className="p-6 text-error">Failed to load forecast data.</div>;

    // Filter and compute derived metrics
    const forecasts = emerging.map((e: any) => {
        const currentPCIS = e.pcis_score || e.hotspot_severity || 0;
        const prior = Math.max(e.mean_weekly_prior || 1, 1);
        const recent = e.mean_weekly_recent || 0;
        let growthPct = ((recent - prior) / prior) * 100;
        
        // Cap growth to a realistic maximum of 50%
        growthPct = Math.max(0, Math.min(growthPct, 50));
        
        const forecastPCIS = currentPCIS * (1 + (growthPct / 100));
        
        let category = 'Low';
        if (forecastPCIS > 60) category = 'Critical';
        else if (forecastPCIS > 40) category = 'High';
        else if (forecastPCIS > 20) category = 'Medium';

        return {
            ...e,
            currentPCIS,
            forecastPCIS,
            growthPct,
            category
        };
    }).sort((a: any, b: any) => b.forecastPCIS - a.forecastPCIS).slice(0, 15);

    // Aggregate Risk Category Distribution
    const categoryCounts = forecasts.reduce((acc: any, cur: any) => {
        acc[cur.category] = (acc[cur.category] || 0) + 1;
        return acc;
    }, {});
    const pieData = Object.keys(categoryCounts).map(k => ({ name: k, value: categoryCounts[k] }));
    const COLORS = { 'Critical': '#ffb4ab', 'High': '#f3aeff', 'Medium': '#ffd54f', 'Low': '#81c995' };

    // Escalation Trend Chart - Top 4 Hotspots over 4 weeks
    const top4 = forecasts.slice(0, 4);
    const trendData = [0, 1, 2, 3, 4].map(week => {
        const point: any = { name: week === 0 ? 'Current' : `Week ${week}` };
        top4.forEach((f: any) => {
            const shortName = (f.hotspot_name || '').split(' - ')[1] || (f.hotspot_name || '').substring(0, 10);
            // Linear progression from currentPCIS to forecastPCIS over 4 weeks
            const weekValue = f.currentPCIS + ((f.forecastPCIS - f.currentPCIS) * (week / 4));
            point[shortName] = parseFloat(weekValue.toFixed(1));
        });
        return point;
    });
    
    const lineColors = ['#ffb4ab', '#f3aeff', '#a2c9ff', '#ffd54f'];

    return (
        <div className="flex flex-col h-full gap-4 overflow-y-auto custom-scrollbar pr-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 shrink-0">
                <div className="p-4 bg-surface-container-low rounded border ghost-border flex flex-col">
                    <h3 className="text-on-surface font-semibold text-sm mb-4">Forecast Risk Distribution (Next 7 Days)</h3>
                    <div className="flex-1 min-h-[150px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={40}
                                    outerRadius={60}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS] || '#8884d8'} />
                                    ))}
                                </Pie>
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#1e1e1e', borderColor: '#333' }}
                                    itemStyle={{ color: '#dfe2eb' }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="flex justify-center gap-4 mt-2 text-xs">
                        {pieData.map(d => (
                            <div key={d.name} className="flex items-center gap-1">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[d.name as keyof typeof COLORS] }}></div>
                                <span className="text-on-surface-variant">{d.name} ({d.value})</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="md:col-span-2 p-4 bg-surface-container-low rounded border ghost-border flex flex-col">
                    <h3 className="text-on-surface font-semibold text-sm mb-4">Risk Trend (Top Critical Sectors)</h3>
                    <div className="flex-1 min-h-[150px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={trendData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                                <XAxis dataKey="name" stroke="#666" fontSize={10} />
                                <YAxis stroke="#666" fontSize={10} domain={['auto', 'auto']} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#1e1e1e', borderColor: '#333' }}
                                    itemStyle={{ color: '#dfe2eb' }}
                                />
                                <Legend wrapperStyle={{ fontSize: '10px' }} />
                                {top4.map((f: any, i: number) => {
                                    const shortName = (f.hotspot_name || '').split(' - ')[1] || (f.hotspot_name || '').substring(0, 10);
                                    return (
                                        <Line key={i} type="monotone" dataKey={shortName} stroke={lineColors[i]} strokeWidth={2} dot={{ r: 3, fill: lineColors[i] }} />
                                    );
                                })}
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 shrink-0 flex-1 min-h-0">
                <div className="md:col-span-2 bg-surface-container-low rounded border ghost-border flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-outline-variant bg-surface-container-high">
                        <h3 className="text-on-surface font-semibold text-sm">Top Future Hotspots</h3>
                    </div>
                    <div className="overflow-y-auto flex-1 custom-scrollbar">
                        <table className="w-full text-left text-sm text-on-surface-variant">
                            <thead className="bg-surface-container-high text-xs uppercase sticky top-0 shadow-sm z-10">
                                <tr>
                                    <th className="px-4 py-3">Location</th>
                                    <th className="px-4 py-3 text-right">Current PCIS</th>
                                    <th className="px-4 py-3 text-right text-error">Forecast PCIS</th>
                                    <th className="px-4 py-3 text-right">Growth %</th>
                                    <th className="px-4 py-3">Risk Category</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-outline-variant">
                                {forecasts.map((f: any, i: number) => (
                                    <tr key={i} className="hover:bg-surface-container-highest transition-colors">
                                        <td className="px-4 py-3 font-medium text-on-surface max-w-[200px] truncate" title={f.hotspot_name}>{f.hotspot_name}</td>
                                        <td className="px-4 py-3 text-right font-mono-data">{f.currentPCIS.toFixed(1)}</td>
                                        <td className="px-4 py-3 text-right font-mono-data text-error font-bold">{f.forecastPCIS.toFixed(1)}</td>
                                        <td className="px-4 py-3 text-right font-mono-data text-secondary">+{f.growthPct.toFixed(1)}%</td>
                                        <td className="px-4 py-3">
                                            <span className="px-2 py-0.5 rounded text-[10px] uppercase tracking-wider bg-surface" style={{ color: COLORS[f.category as keyof typeof COLORS], border: `1px solid ${COLORS[f.category as keyof typeof COLORS]}40` }}>
                                                {f.category}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="bg-surface-container-low rounded border ghost-border flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-outline-variant bg-surface-container-high">
                        <h3 className="text-on-surface font-semibold text-sm">Intervention Recommendation</h3>
                    </div>
                    <div className="overflow-y-auto flex-1 custom-scrollbar p-4 space-y-4">
                        {forecasts.slice(0, 4).map((f: any, i: number) => {
                            const neededOfficers = Math.min(12, Math.max(1, Math.ceil((f.forecastPCIS - f.currentPCIS) / 2)));
                            const reduction = (f.forecastPCIS - f.currentPCIS) * 0.8;
                            const confidence = Math.max(70, Math.min(95, Math.round(80 + (f.growthPct / 2))));
                            return (
                                <div key={i} className="bg-surface p-4 rounded border border-outline-variant flex flex-col gap-2">
                                    <div className="text-xs font-bold uppercase tracking-widest text-primary">Deploy {neededOfficers} Officers</div>
                                    <div className="text-sm font-semibold text-on-surface truncate" title={f.hotspot_name}>
                                        {f.hotspot_name.split(' - ')[1] || f.hotspot_name.substring(0,20)}
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 mt-2">
                                        <div>
                                            <div className="text-[10px] text-on-surface-variant uppercase tracking-wider">Expected Reduction</div>
                                            <div className="text-sm font-mono-data text-secondary font-bold">-{reduction.toFixed(1)} PCIS</div>
                                        </div>
                                        <div>
                                            <div className="text-[10px] text-on-surface-variant uppercase tracking-wider">Confidence</div>
                                            <div className="text-sm font-mono-data text-on-surface">{confidence}%</div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RiskForecast;
