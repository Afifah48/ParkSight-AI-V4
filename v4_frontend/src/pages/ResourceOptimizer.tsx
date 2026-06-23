import { useRecommendations, useHotspots } from '../api/queries';
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { MapContainer, TileLayer, CircleMarker, Tooltip as LeafletTooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const ResourceOptimizer = () => {
    const { data: recs, isLoading: recsLoading, error } = useRecommendations();
    const { data: hotspots, isLoading: hotspotsLoading } = useHotspots();

    if (recsLoading || hotspotsLoading) return <div className="p-6 text-on-surface">Optimizing Resource Allocation...</div>;
    if (error || !recs) return <div className="p-6 text-error">Failed to load resource optimizer.</div>;

    const deployments = recs.patrol_deployments || [];
    const totalOfficersNeeded = deployments.reduce((sum: number, d: any) => sum + (d.officers_recommended || 0), 0);
    const totalAvailable = 150; // Base baseline
    const remainingCapacity = Math.max(0, totalAvailable - totalOfficersNeeded);
    const utilization = Math.min(100, (totalOfficersNeeded / totalAvailable) * 100);
    const coverage = Math.min(100, Math.round((deployments.reduce((sum: number, d: any) => sum + (d.target_hotspots?.length || 0), 0) / Math.max(1, hotspots?.length || 1)) * 100));
    const priorityCoverage = Math.min(100, Math.round(coverage * 1.2));

    // Prepare data for Sector Resource Distribution (PieChart)
    const pieData = deployments.map((d: any) => ({
        name: d.police_station,
        value: d.officers_recommended || 0
    })).filter((d: any) => d.value > 0).sort((a: any, b: any) => b.value - a.value);

    const COLORS = ['#ffb4ab', '#f3aeff', '#a2c9ff', '#81c995', '#ffd54f', '#d7c2ff', '#ffb4e5', '#80d8d0'];

    // Map Overlays Calculation
    const sectorCenters = deployments.map((d: any) => {
        const sectorHs = (hotspots || []).filter((h: any) => h.police_station === d.police_station);
        if (sectorHs.length === 0) return null;
        const avgLat = sectorHs.reduce((acc: number, h: any) => acc + h.latitude, 0) / sectorHs.length;
        const avgLng = sectorHs.reduce((acc: number, h: any) => acc + h.longitude, 0) / sectorHs.length;
        return {
            station: d.police_station,
            lat: avgLat,
            lng: avgLng,
            officers: d.officers_recommended,
            priority: d.max_priority
        };
    }).filter(Boolean);

    return (
        <div className="flex flex-col gap-4 h-full overflow-y-auto custom-scrollbar pr-2">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0">
                <div className="p-4 bg-surface-container-low rounded border ghost-border flex flex-col justify-center">
                    <div className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">Officer Utilization</div>
                    <div className="text-3xl text-primary font-mono-data mt-1">{utilization.toFixed(1)}%</div>
                </div>
                <div className="p-4 bg-surface-container-low rounded border ghost-border flex flex-col justify-center">
                    <div className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">Coverage %</div>
                    <div className="text-3xl text-secondary font-mono-data mt-1">{coverage}%</div>
                </div>
                <div className="p-4 bg-surface-container-low rounded border ghost-border flex flex-col justify-center">
                    <div className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">Priority Coverage</div>
                    <div className="text-3xl text-[#81c995] font-mono-data mt-1">{priorityCoverage}%</div>
                </div>
                <div className="p-4 bg-surface-container-low rounded border ghost-border flex flex-col justify-center border-l-4 border-l-error">
                    <div className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">Remaining Capacity</div>
                    <div className="text-3xl text-error font-mono-data mt-1">{remainingCapacity} Units</div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-64 shrink-0">
                <div className="bg-surface-container-low rounded border ghost-border p-4 flex flex-col relative overflow-hidden">
                    <h3 className="text-on-surface font-semibold text-sm mb-2 z-10">Sector Resource Distribution</h3>
                    <div className="flex-1 min-h-0 relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={40}
                                    outerRadius={70}
                                    paddingAngle={2}
                                    dataKey="value"
                                    nameKey="name"
                                >
                                    {pieData.map((_entry: any, index: number) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <RechartsTooltip 
                                    contentStyle={{ backgroundColor: '#1e1e1e', borderColor: '#333' }}
                                    itemStyle={{ color: '#dfe2eb' }}
                                    formatter={(value: any, name: any) => [`${value} Officers`, name]}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="md:col-span-2 bg-surface-container-low rounded border ghost-border flex flex-col overflow-hidden relative">
                    <div className="absolute top-0 left-0 w-full p-4 z-[400] pointer-events-none bg-gradient-to-b from-[#0d1117] to-transparent">
                        <h3 className="text-on-surface font-semibold text-sm drop-shadow-md">Deployment Map</h3>
                    </div>
                    <div className="flex-1 w-full relative z-0">
                        <MapContainer 
                            center={[12.9716, 77.5946]} 
                            zoom={12} 
                            style={{ height: '100%', width: '100%', background: '#0d1117' }}
                            zoomControl={false}
                        >
                            <TileLayer
                                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                            />
                            {sectorCenters.map((s: any, i: number) => (
                                <CircleMarker
                                    key={i}
                                    center={[s.lat, s.lng]}
                                    radius={Math.max(10, Math.min(30, s.officers * 2))}
                                    fillColor={s.priority > 60 ? '#ffb4ab' : '#a2c9ff'}
                                    color={s.priority > 60 ? '#ffb4ab' : '#a2c9ff'}
                                    weight={2}
                                    opacity={0.8}
                                    fillOpacity={0.4}
                                >
                                    <LeafletTooltip permanent direction="center" className="bg-transparent border-none shadow-none text-on-surface font-mono-data font-bold text-sm text-center">
                                        <div style={{ textShadow: '0px 0px 4px #000' }}>
                                            {s.officers}
                                        </div>
                                    </LeafletTooltip>
                                </CircleMarker>
                            ))}
                        </MapContainer>
                    </div>
                </div>
            </div>

            <div className="bg-surface-container-low rounded border ghost-border flex flex-col flex-1 min-h-0 overflow-hidden">
                <div className="p-4 border-b border-outline-variant bg-surface-container-high shrink-0">
                    <h3 className="text-on-surface font-semibold">Dynamic Allocation Recommendations</h3>
                </div>
                <div className="overflow-y-auto custom-scrollbar flex-1">
                    <table className="w-full text-left text-sm text-on-surface-variant">
                        <thead className="bg-surface-container text-[10px] tracking-wider uppercase sticky top-0 shadow-sm z-10">
                            <tr>
                                <th className="px-4 py-3">Station / Sector</th>
                                <th className="px-4 py-3 text-right">Target Hotspots</th>
                                <th className="px-4 py-3 text-right">Patrol Routes</th>
                                <th className="px-4 py-3 text-right">Max Priority</th>
                                <th className="px-4 py-3 text-right text-primary">Required Officers</th>
                                <th className="px-4 py-3">Deployment Strategy</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-variant">
                            {deployments.map((d: any, i: number) => {
                                const isHighRisk = d.max_priority > 60;
                                return (
                                    <tr key={i} className={`hover:bg-surface-container-highest transition-colors ${isHighRisk ? 'border-l-4 border-l-error bg-error-container/5' : 'border-l-4 border-l-transparent'}`}>
                                        <td className={`px-4 py-3 font-medium ${isHighRisk ? 'text-error' : 'text-on-surface'}`}>{d.police_station}</td>
                                        <td className="px-4 py-3 text-right font-mono-data">{d.target_hotspots?.length || 0}</td>
                                        <td className="px-4 py-3 text-right font-mono-data">{d.n_routes}</td>
                                        <td className="px-4 py-3 text-right font-mono-data text-secondary">{d.max_priority?.toFixed(1)}</td>
                                        <td className="px-4 py-3 text-right font-mono-data text-primary font-bold">
                                            {((d.officers_recommended / totalOfficersNeeded) * 100).toFixed(1)}% <br/>
                                            <span className="text-[10px] text-on-surface-variant">({d.officers_recommended} units)</span>
                                        </td>
                                        <td className="px-4 py-3 text-xs max-w-xs">{d.deployment_note}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default ResourceOptimizer;
