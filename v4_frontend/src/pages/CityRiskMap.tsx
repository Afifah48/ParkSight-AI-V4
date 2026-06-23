import { MapContainer, TileLayer, CircleMarker, Tooltip as LeafletTooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useHotspots } from '../api/queries';
import { useState, useEffect } from 'react';
import L from 'leaflet';
import 'leaflet.heat';

const getColor = (band: string) => {
    switch(band) {
        case 'Critical': return '#ffb4ab'; 
        case 'High': return '#f3aeff'; 
        case 'Medium': return '#a2c9ff'; 
        default: return '#81c995'; 
    }
};

// Heatmap Layer Component
const HeatmapLayer = ({ points }: { points: Array<[number, number, number]> }) => {
    const map = useMap();
    
    useEffect(() => {
        if (!points || points.length === 0) return;
        
        const heatLayer = (L as any).heatLayer(points, {
            radius: 25,
            blur: 15,
            maxZoom: 14,
            gradient: {
                0.2: '#81c995', // Low
                0.5: '#a2c9ff', // Medium
                0.8: '#f3aeff', // High
                1.0: '#ffb4ab'  // Critical
            }
        }).addTo(map);
        
        return () => {
            map.removeLayer(heatLayer);
        };
    }, [map, points]);

    return null;
};

const CityRiskMap = () => {
    const { data: hotspots, isLoading, error } = useHotspots();
    const [viewMode, setViewMode] = useState<'bubble' | 'heatmap'>('bubble');
    const [activeLayers, setActiveLayers] = useState({
        Critical: true,
        High: true,
        Medium: true,
        Low: true
    });
    const [selectedHotspot, setSelectedHotspot] = useState<any>(null);

    if (isLoading) {
        return <div className="p-6 text-on-surface">Loading Geospatial Data...</div>;
    }

    if (error || !hotspots) {
        return <div className="p-6 text-error">Failed to load map data.</div>;
    }

    const toggleLayer = (layer: keyof typeof activeLayers) => {
        setActiveLayers(prev => ({...prev, [layer]: !prev[layer]}));
    };

    const visibleHotspots = hotspots.filter((hs: any) => {
        const band = hs.priority_band as keyof typeof activeLayers;
        return activeLayers[band] ?? true;
    });

    const heatPoints = visibleHotspots.map((hs: any) => [
        hs.latitude, 
        hs.longitude, 
        (hs.priority_score || 50) / 100 // Intensity 0-1
    ]);

    return (
        <div className="flex gap-4 h-full flex-col lg:flex-row">
            <div className="flex-1 border border-outline-variant rounded-lg relative overflow-hidden z-0 shadow-lg min-h-[400px]">
                <MapContainer 
                    center={[12.9716, 77.5946]} // Bangalore
                    zoom={12} 
                    style={{ height: '100%', width: '100%', background: '#0d1117' }}
                    zoomControl={false}
                >
                    <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    />
                    
                    {viewMode === 'heatmap' ? (
                        <HeatmapLayer points={heatPoints} />
                    ) : (
                        visibleHotspots.map((hs: any, i: number) => {
                            const radius = Math.max(4, Math.min(15, (hs.violation_count || 10) / 20));
                            return (
                                <CircleMarker
                                    key={i}
                                    center={[hs.latitude, hs.longitude]}
                                    radius={radius}
                                    fillColor={getColor(hs.priority_band)}
                                    color={getColor(hs.priority_band)}
                                    weight={1}
                                    opacity={0.8}
                                    fillOpacity={0.4}
                                    eventHandlers={{
                                        click: () => setSelectedHotspot(hs),
                                    }}
                                >
                                    <LeafletTooltip className="bg-surface-container-high text-on-surface border border-outline-variant rounded p-2 text-xs shadow-lg">
                                        <div className="font-bold">{hs.hotspot_name}</div>
                                        <div className="text-[10px] text-on-surface-variant uppercase mt-1">Click for details</div>
                                    </LeafletTooltip>
                                </CircleMarker>
                            );
                        })
                    )}
                </MapContainer>
                
                {/* View Mode Toggle */}
                <div className="absolute top-4 left-4 z-[400] bg-surface-container-high p-1 rounded-lg ghost-border flex gap-1 shadow-lg">
                    <button 
                        onClick={() => setViewMode('bubble')}
                        className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded transition-colors ${viewMode === 'bubble' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest'}`}
                    >
                        Bubble View
                    </button>
                    <button 
                        onClick={() => setViewMode('heatmap')}
                        className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded transition-colors ${viewMode === 'heatmap' ? 'bg-secondary text-on-secondary' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest'}`}
                    >
                        Heatmap
                    </button>
                </div>
                
                {/* Layer Filters */}
                <div className="absolute bottom-4 left-4 z-[400] bg-surface-container-high p-4 rounded-lg ghost-border flex flex-col gap-3 shadow-lg">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-on-surface">Intelligence Filters</h3>
                    <div className="flex flex-col gap-2">
                        {['Critical', 'High', 'Medium', 'Low'].map((band) => (
                            <label key={band} className="flex items-center gap-2 text-xs text-on-surface-variant cursor-pointer hover:text-on-surface transition-colors">
                                <input 
                                    type="checkbox" 
                                    checked={activeLayers[band as keyof typeof activeLayers]} 
                                    onChange={() => toggleLayer(band as keyof typeof activeLayers)}
                                    className="rounded border-outline-variant bg-surface-container accent-primary w-3 h-3 cursor-pointer"
                                />
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: getColor(band) }}></div> 
                                {band} Priority
                            </label>
                        ))}
                    </div>
                </div>
                
                {/* Map KPIs */}
                <div className="absolute top-4 right-4 z-[400] bg-surface-container-high px-4 py-2 rounded-lg ghost-border shadow-lg flex gap-4 text-center">
                    <div>
                        <div className="text-[10px] text-on-surface-variant uppercase font-bold tracking-wider">Total Targets</div>
                        <div className="text-lg font-mono-data text-on-surface">{visibleHotspots.length}</div>
                    </div>
                    <div className="border-l border-outline-variant pl-4">
                        <div className="text-[10px] text-on-surface-variant uppercase font-bold tracking-wider">Avg PCIS</div>
                        <div className="text-lg font-mono-data text-primary">
                            {(visibleHotspots.reduce((acc: number, cur: any) => acc + (cur.pcis_score || cur.hotspot_severity || 0), 0) / (visibleHotspots.length || 1)).toFixed(1)}
                        </div>
                    </div>
                </div>
            </div>

            {/* Hotspot Details Panel */}
            <div className="w-full lg:w-80 flex flex-col gap-4 shrink-0 overflow-y-auto custom-scrollbar">
                {selectedHotspot ? (
                    <div className="bg-surface-container-low rounded border ghost-border overflow-hidden flex flex-col animate-fade-in">
                        <div className="p-4 border-b border-outline-variant" style={{ backgroundColor: `${getColor(selectedHotspot.priority_band)}20` }}>
                            <div className="text-[10px] text-on-surface-variant uppercase tracking-widest font-bold mb-1">Target Location</div>
                            <h2 className="text-lg font-bold text-on-surface">{selectedHotspot.hotspot_name}</h2>
                            <div className="text-xs text-on-surface-variant mt-1">{selectedHotspot.police_station} Sector</div>
                        </div>
                        <div className="p-4 flex flex-col gap-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-surface-container rounded p-3 border border-outline-variant">
                                    <div className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">PCIS Score</div>
                                    <div className="text-2xl font-mono-data font-bold text-on-surface">{(selectedHotspot.pcis_score || selectedHotspot.hotspot_severity || 0).toFixed(1)}</div>
                                </div>
                                <div className="bg-surface-container rounded p-3 border border-outline-variant">
                                    <div className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Violations</div>
                                    <div className="text-2xl font-mono-data font-bold text-primary">{selectedHotspot.violation_count || 0}</div>
                                </div>
                                <div className="col-span-2 bg-surface-container rounded p-3 border border-outline-variant flex justify-between items-center">
                                    <div className="text-[10px] text-on-surface-variant uppercase tracking-wider">Risk Band</div>
                                    <div className="px-2 py-1 rounded text-xs uppercase font-bold tracking-wider" style={{ backgroundColor: getColor(selectedHotspot.priority_band), color: '#1c2026' }}>
                                        {selectedHotspot.priority_band}
                                    </div>
                                </div>
                            </div>
                            
                            <div className="bg-[#0d1117] p-3 rounded border border-outline-variant">
                                <div className="text-[10px] text-on-surface-variant uppercase tracking-wider mb-1">Forecast Risk (W+4)</div>
                                <div className="flex justify-between items-end mt-1">
                                    <span className="text-sm font-semibold text-error">+{(selectedHotspot.drift_score || 15).toFixed(1)}% Growth</span>
                                    <span className="font-mono-data font-bold text-on-surface">{((selectedHotspot.pcis_score || 20) * (1 + (selectedHotspot.drift_score || 15)/100)).toFixed(1)} PCIS</span>
                                </div>
                            </div>

                            <div className="bg-primary-container/10 p-3 rounded border border-primary/30">
                                <div className="text-[10px] text-primary uppercase tracking-wider font-bold mb-1">Recommended Action</div>
                                <div className="text-sm text-on-surface font-semibold mb-1">
                                    {selectedHotspot.priority_band === 'Critical' ? 'Deploy 8-12 Officers (Priority Patrol)' :
                                     selectedHotspot.priority_band === 'High' ? 'Deploy 4-6 Officers (Targeted Ticketing)' :
                                     selectedHotspot.priority_band === 'Medium' ? 'Peak-Hour Enforcement' : 'Monitoring Only'}
                                </div>
                                <div className="text-xs text-on-surface-variant">Focus on repeat offenders and illegal parking containment.</div>
                            </div>
                            
                            <button className="w-full py-2 bg-surface-container-highest hover:bg-outline-variant border border-outline-variant rounded transition-colors text-xs font-bold uppercase tracking-wider cursor-pointer">
                                Dispatch Unit
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="bg-surface-container-low rounded border ghost-border p-6 flex flex-col items-center justify-center text-center h-full min-h-[300px]">
                        <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-2">touch_app</span>
                        <h3 className="text-on-surface font-semibold mb-1">No Target Selected</h3>
                        <p className="text-xs text-on-surface-variant">Click on any hotspot bubble on the map to view detailed operational intelligence and dispatch recommendations.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default CityRiskMap;
