import { useRoutes } from '../api/queries';
import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const getColor = (band: string) => {
    switch(band) {
        case 'Critical': return '#ffb4ab'; // error
        case 'High': return '#f3aeff'; // secondary
        case 'Medium': return '#a2c9ff'; // primary
        default: return '#81c995'; // green/low
    }
};

const PatrolPlanner = () => {
    const { data: routes, isLoading, error } = useRoutes();
    const [selectedStation, setSelectedStation] = useState<string>('City Market');
    const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

    // Group routes by station
    const stations = [...new Set((routes || []).map((r: any) => r.police_station))].sort() as string[];
    const stationRoutes = (routes || []).filter((r: any) => r.police_station === selectedStation);
    
    // Group by route_id
    const groupedRoutes = stationRoutes.reduce((acc: any, curr: any) => {
        if (!acc[curr.route_id]) acc[curr.route_id] = [];
        acc[curr.route_id].push(curr);
        return acc;
    }, {});

    useEffect(() => {
        // Auto-select first route when station changes
        const keys = Object.keys(groupedRoutes);
        if (keys.length > 0) {
            setSelectedRouteId(keys[0]);
        } else {
            setSelectedRouteId(null);
        }
    }, [selectedStation, routes]); // Re-run if routes or station change

    if (isLoading) return <div className="p-6 text-on-surface">Calculating optimal patrol routes...</div>;
    if (error || !routes) return <div className="p-6 text-error">Failed to load patrol routes.</div>;

    const mapCenter = stationRoutes.length > 0 
        ? [stationRoutes[0].latitude, stationRoutes[0].longitude] 
        : [12.9716, 77.5946];

    return (
        <div className="flex gap-4 h-full flex-col lg:flex-row">
            <div className="w-64 bg-surface-container-low rounded border ghost-border p-4 flex flex-col shrink-0">
                <h3 className="text-on-surface font-semibold mb-4">Select Sector</h3>
                <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 pr-2">
                    {stations.map((station: string) => (
                        <button
                            key={station}
                            onClick={() => setSelectedStation(station)}
                            className={`w-full text-left px-3 py-2 rounded text-sm transition-colors cursor-pointer ${
                                selectedStation === station 
                                ? 'bg-primary-container/20 border-l-2 border-primary text-primary font-semibold' 
                                : 'text-on-surface-variant hover:bg-surface-container-highest border-l-2 border-transparent'
                            }`}
                        >
                            {station}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex-1 flex flex-col gap-4 overflow-hidden">
                <div className="p-4 bg-surface-container-low rounded border ghost-border flex justify-between items-center shrink-0">
                    <div>
                        <h2 className="text-xl text-primary font-semibold">{selectedStation} Sector Routes</h2>
                        <p className="text-sm text-on-surface-variant mt-1">Generated based on dynamic priority scoring and geospatial proximity.</p>
                    </div>
                </div>

                <div className="flex-1 flex gap-4 min-h-0 flex-col lg:flex-row">
                    <div className="w-full lg:w-5/12 flex flex-col gap-4 overflow-y-auto custom-scrollbar pr-2">
                        {Object.keys(groupedRoutes).map(routeId => {
                            const stops = groupedRoutes[routeId].sort((a: any, b: any) => a.stop_order - b.stop_order);
                            const totalDistance = stops.reduce((acc: number, curr: any) => acc + (curr.distance_from_prev_km || 0), 0);
                            const responseTime = Math.round((totalDistance / 30) * 60) + stops.length * 5; // 30km/h + 5m per stop
                            const totalScore = stops.reduce((acc: number, curr: any) => acc + (curr.priority_score || 0), 0);
                            const coverageScore = Math.min(100, Math.round((totalScore / Math.max(1, stops.length)) * 1.5));
                            
                            const isSelected = selectedRouteId === routeId;

                            return (
                                <div key={routeId} 
                                     className={`bg-surface-container-low rounded border overflow-hidden shrink-0 transition-colors cursor-pointer ${
                                         isSelected ? 'border-primary shadow-[0_0_10px_rgba(162,201,255,0.1)]' : 'ghost-border hover:border-outline'
                                     }`}
                                     onClick={() => setSelectedRouteId(routeId)}
                                >
                                    <div className={`p-4 border-b flex justify-between items-center ${
                                        isSelected ? 'bg-primary-container/10 border-primary/30' : 'bg-surface-container-highest border-outline-variant'
                                    }`}>
                                        <h3 className={`font-bold font-mono-data ${isSelected ? 'text-primary' : 'text-on-surface'}`}>{routeId}</h3>
                                        <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded ${isSelected ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface-variant'}`}>
                                            {isSelected ? 'Selected' : 'Click to Select'}
                                        </span>
                                    </div>
                                    
                                    {isSelected && (
                                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2 p-3 bg-surface-container border-b border-outline-variant">
                                            <div>
                                                <div className="text-[10px] text-on-surface-variant uppercase">Total Distance</div>
                                                <div className="font-mono-data text-sm font-bold text-secondary">{totalDistance.toFixed(1)} km</div>
                                            </div>
                                            <div>
                                                <div className="text-[10px] text-on-surface-variant uppercase">Est. Time</div>
                                                <div className="font-mono-data text-sm font-bold text-primary">{responseTime} mins</div>
                                            </div>
                                            <div>
                                                <div className="text-[10px] text-on-surface-variant uppercase">Coverage Score</div>
                                                <div className="font-mono-data text-sm font-bold text-[#81c995]">{coverageScore}/100</div>
                                            </div>
                                            <div>
                                                <div className="text-[10px] text-on-surface-variant uppercase">Patrol Stops</div>
                                                <div className="font-mono-data text-sm">{stops.length}</div>
                                            </div>
                                            <div>
                                                <div className="text-[10px] text-on-surface-variant uppercase">Response Time</div>
                                                <div className="font-mono-data text-sm">~{Math.round(responseTime / Math.max(1, stops.length))}m / stop</div>
                                            </div>
                                        </div>
                                    )}

                                    <table className="w-full text-left text-xs text-on-surface-variant">
                                        <thead className="bg-surface-container text-[10px] uppercase">
                                            <tr>
                                                <th className="px-3 py-2">Stop</th>
                                                <th className="px-3 py-2">Target Node</th>
                                                <th className="px-3 py-2">Band</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-outline-variant">
                                            {stops.map((stop: any, index: number) => {
                                                const isCritical = stop.priority_band === 'Critical';
                                                return (
                                                    <tr key={index} className="hover:bg-surface-container-highest transition-colors">
                                                        <td className="px-3 py-2 font-mono-data">{stop.stop_order}</td>
                                                        <td className={`px-3 py-2 font-medium truncate max-w-[150px] ${isCritical ? 'text-error' : 'text-on-surface'}`} title={stop.hotspot_name}>{stop.hotspot_name.split(' - ')[1] || stop.hotspot_name.substring(0,20)}</td>
                                                        <td className="px-3 py-2">
                                                            <span className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider ${
                                                                isCritical ? 'bg-error-container text-on-error-container' : 
                                                                stop.priority_band === 'High' ? 'bg-secondary-container text-on-secondary-container' : 
                                                                stop.priority_band === 'Medium' ? 'bg-primary-container/20 text-primary' :
                                                                'bg-[#81c995]/20 text-[#81c995]'
                                                            }`}>
                                                                {stop.priority_band}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            );
                        })}
                    </div>

                    <div className="w-full lg:w-7/12 bg-surface-container-low rounded border ghost-border overflow-hidden relative">
                        <MapContainer 
                            center={mapCenter as [number, number]} 
                            zoom={13} 
                            style={{ height: '100%', width: '100%', background: '#0d1117' }}
                            zoomControl={false}
                            key={selectedStation} // Re-mount on station change to recenter
                        >
                            <TileLayer
                                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                            />
                            
                            {Object.keys(groupedRoutes).map((routeId) => {
                                const stops = groupedRoutes[routeId].sort((a: any, b: any) => a.stop_order - b.stop_order);
                                const positions = stops.map((s: any) => [s.latitude, s.longitude] as [number, number]);
                                const isSelected = selectedRouteId === routeId;
                                
                                // Dim non-selected routes
                                const routeColor = isSelected ? '#a2c9ff' : '#444c56';
                                const weight = isSelected ? 4 : 2;
                                const opacity = isSelected ? 1 : 0.4;

                                return (
                                    <div key={routeId}>
                                        <Polyline positions={positions} pathOptions={{ color: routeColor, weight, opacity }} />
                                        {stops.map((stop: any, sIdx: number) => (
                                            <CircleMarker
                                                key={`${routeId}-${sIdx}`}
                                                center={[stop.latitude, stop.longitude]}
                                                radius={isSelected ? (stop.priority_band === 'Critical' ? 8 : 6) : 4}
                                                fillColor={isSelected ? getColor(stop.priority_band) : '#444c56'}
                                                color={isSelected ? "#000" : "transparent"}
                                                weight={1}
                                                opacity={opacity}
                                                fillOpacity={opacity}
                                            >
                                                <Tooltip className="bg-surface-container-high text-on-surface border border-outline-variant rounded p-2 text-xs">
                                                    <strong>{stop.hotspot_name}</strong><br/>
                                                    Stop #{stop.stop_order} | Route: {routeId}<br/>
                                                    Priority: {stop.priority_band}
                                                </Tooltip>
                                            </CircleMarker>
                                        ))}
                                    </div>
                                );
                            })}
                        </MapContainer>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PatrolPlanner;
