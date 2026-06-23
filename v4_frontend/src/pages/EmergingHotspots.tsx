import { useEmerging } from '../api/queries';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts';

const EmergingHotspots = () => {
    const { data: emerging, isLoading, error } = useEmerging();

    if (isLoading) return <div className="p-6 text-on-surface">Loading Emerging Hotspot Analysis...</div>;
    if (error || !emerging) return <div className="p-6 text-error">Failed to load emerging hotspots.</div>;

    // Take top 10 for the chart
    const chartData = emerging.slice(0, 10).map((h: any) => ({
        name: h.hotspot_name.split(' - ')[0], // just the ID part for x-axis
        fullName: h.hotspot_name,
        prior: h.mean_weekly_prior || 0,
        recent: h.mean_weekly_recent || 0,
        drift: h.drift_score?.toFixed(1) || 0
    }));

    return (
        <div className="flex flex-col gap-6 h-full">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="p-4 bg-surface-container-low rounded border ghost-border">
                    <h3 className="text-primary mb-4">Growth Acceleration Analysis</h3>
                    <div className="h-64 w-full text-on-surface-variant">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#31353c" />
                                <XAxis dataKey="name" stroke="#8b919d" fontSize={12} />
                                <YAxis stroke="#8b919d" fontSize={12} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#1c2026', borderColor: '#31353c' }}
                                    itemStyle={{ color: '#dfe2eb' }}
                                />
                                <Legend wrapperStyle={{ fontSize: '12px', color: '#c0c7d4' }} />
                                <Bar dataKey="prior" name="Prior Avg (Weekly)" fill="#761091" radius={[2, 2, 0, 0]} />
                                <Bar dataKey="recent" name="Recent Avg (Weekly)" fill="#a2c9ff" radius={[2, 2, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div className="bg-surface-container-low rounded border ghost-border overflow-hidden flex-1 flex flex-col">
                <div className="p-4 border-b border-outline-variant">
                    <h3 className="text-on-surface font-semibold">Top Emerging Targets</h3>
                </div>
                <div className="overflow-y-auto flex-1 custom-scrollbar">
                    <table className="w-full text-left text-sm text-on-surface-variant">
                        <thead className="bg-surface-container-high text-xs uppercase sticky top-0">
                            <tr>
                                <th className="px-4 py-3">Hotspot</th>
                                <th className="px-4 py-3">Station</th>
                                <th className="px-4 py-3 text-right">Prior Avg</th>
                                <th className="px-4 py-3 text-right">Recent Avg</th>
                                <th className="px-4 py-3 text-right text-secondary">Drift Score</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant">
                            {emerging.map((h: any, i: number) => (
                                <tr key={i} className="hover:bg-surface-container-highest transition-colors">
                                    <td className="px-4 py-3 font-medium text-on-surface">{h.hotspot_name}</td>
                                    <td className="px-4 py-3">{h.police_station}</td>
                                    <td className="px-4 py-3 text-right font-mono-data">{h.mean_weekly_prior?.toFixed(1)}</td>
                                    <td className="px-4 py-3 text-right font-mono-data text-primary">{h.mean_weekly_recent?.toFixed(1)}</td>
                                    <td className="px-4 py-3 text-right font-mono-data text-secondary">{h.drift_score?.toFixed(1)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default EmergingHotspots;
