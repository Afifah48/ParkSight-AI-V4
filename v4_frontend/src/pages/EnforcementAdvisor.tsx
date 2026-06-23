import { useRecommendations } from '../api/queries';

const EnforcementAdvisor = () => {
    const { data: recs, isLoading, error } = useRecommendations();

    if (isLoading) return <div className="p-6 text-on-surface">Generating Enforcement Recommendations...</div>;
    if (error || !recs) return <div className="p-6 text-error">Failed to load enforcement advisor.</div>;

    const actions = recs.top_actions || [];
    const deployments = recs.patrol_deployments || [];

    const actionTypes = [
        'Patrol Increase',
        'Repeat Offender Sweep',
        'Targeted Ticketing',
        'Peak-Hour Enforcement',
        'Towing Operation',
        'Observation Patrol',
        'Monitoring Only'
    ];

    const assignActionType = (hotspot: any, index: number) => {
        if (hotspot.drift_score > 80) return 'Patrol Increase';
        if (hotspot.violation_count > 1000) return 'Repeat Offender Sweep';
        if (hotspot.priority_band === 'Low') return 'Monitoring Only';
        if (hotspot.priority_score > 60) return 'Peak-Hour Enforcement';
        return actionTypes[index % actionTypes.length];
    };

    return (
        <div className="flex flex-col gap-4 h-auto overflow-visible w-full pb-8">
            <div className="p-4 bg-surface-container-low rounded border ghost-border flex justify-between items-center shrink-0">
                <div>
                    <h2 className="text-xl text-primary font-semibold">Priority Action Directives</h2>
                    <p className="text-sm text-on-surface-variant mt-1">Multi-objective recommendations targeting congestion, violations, and growth.</p>
                </div>
                <div className="text-right">
                    <div className="text-2xl text-on-surface font-mono-data">{actions.length}</div>
                    <div className="text-xs text-on-surface-variant uppercase">Critical Directives</div>
                </div>
            </div>

            <div className="advisor-grid grid gap-[20px] items-start w-full" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(550px, 1fr))' }}>
                {actions.map((action: any, i: number) => {
                    const isCritical = action.priority_band === 'Critical';
                    
                    // Match station deployment to get officers recommended
                    const stationDep = deployments.find((d: any) => d.police_station === action.police_station);
                    
                    // Base calculated officers, capped at 12 to maintain operational credibility
                    const baseOfficers = stationDep ? Math.max(1, Math.round(stationDep.officers_recommended / (stationDep.target_hotspots?.length || 1))) : 2;
                    const finalOfficers = action.priority_band === 'Low' || action.priority_band === 'Medium' ? Math.min(baseOfficers, 4) : Math.min(baseOfficers, 12);
                    
                    const patrolVehicles = Math.max(1, Math.floor(finalOfficers / 4));
                    
                    // Estimate impact based on PCIS and priority
                    const expectedImpact = ((action.priority_score / 100) * (finalOfficers / 2)).toFixed(1);
                    const confidence = Math.max(75, Math.min(98, Math.round(action.priority_score + 20)));
                    
                    const actionType = assignActionType(action, i);

                    // Use the original reason without reducing content length
                    const rawReason = action.reason || `PCIS score currently at ${action.pcis_score?.toFixed(1) || 'N/A'}. Persistent target.`;

                    return (
                        <div key={i} className={`advisor-card bg-surface-container-low border ${isCritical ? 'border-error/50 shadow-[0_0_15px_rgba(255,180,171,0.1)]' : 'border-outline-variant'} rounded ghost-border flex flex-col h-auto min-h-[500px] overflow-visible`}>
                            <div className={`p-4 border-b ${isCritical ? 'bg-error-container/10 border-error/20' : 'bg-surface-container-high border-outline-variant'} flex flex-col rounded-t`}>
                                <div className="text-[10px] text-on-surface-variant uppercase font-semibold mb-1 tracking-widest">Action</div>
                                <h3 className={`text-lg font-bold uppercase tracking-wide mb-3 ${isCritical ? 'text-error' : 'text-secondary'}`}>
                                    {actionType}
                                </h3>
                                
                                <div className="text-[10px] text-on-surface-variant uppercase font-semibold mb-1 tracking-widest">Location</div>
                                <h4 className="text-on-surface font-semibold text-sm line-clamp-1" title={action.hotspot_name}>{action.hotspot_name}</h4>
                                <div className="text-xs text-on-surface-variant mt-1">{action.police_station} Sector</div>
                            </div>
                            
                            <div className="p-4 flex-1 flex flex-col gap-3">
                                <div>
                                    <div className="text-[10px] text-on-surface-variant uppercase font-semibold mb-1 tracking-widest">Reason</div>
                                    <div className="bg-[#0d1117] p-3 rounded text-sm text-on-surface border border-outline-variant min-h-[90px] max-h-[120px] overflow-y-auto break-words reason-box">
                                        {rawReason}
                                    </div>
                                </div>

                                {/* Footer Region containing metrics and actions anchored at the bottom */}
                                <div className="card-footer mt-auto grid gap-[12px]" style={{ gridTemplateColumns: '1fr 1fr' }}>
                                    <div className="bg-surface-container rounded p-3 border border-outline-variant">
                                        <div className="text-[10px] text-on-surface-variant uppercase font-semibold tracking-widest">Resources</div>
                                        <div className="text-sm text-primary font-mono-data mt-1">{finalOfficers} officers</div>
                                        <div className="text-xs text-on-surface-variant font-mono-data">{patrolVehicles} patrol vehicles</div>
                                    </div>
                                    <div className="bg-surface-container rounded p-3 border border-outline-variant">
                                        <div className="text-[10px] text-on-surface-variant uppercase font-semibold tracking-widest">Expected Impact</div>
                                        <div className="text-lg text-secondary font-mono-data mt-1">-{expectedImpact}% PCIS</div>
                                    </div>
                                    <div className="bg-surface-container rounded p-3 border border-outline-variant">
                                        <div className="text-[10px] text-on-surface-variant uppercase font-semibold tracking-widest">Confidence</div>
                                        <div className="text-lg text-on-surface font-mono-data mt-1">{confidence}%</div>
                                    </div>
                                    <div className="bg-surface-container rounded p-3 border border-outline-variant">
                                        <div className="text-[10px] text-on-surface-variant uppercase font-semibold tracking-widest">Priority</div>
                                        <div className={`text-sm mt-1 uppercase font-bold tracking-wider ${
                                            isCritical ? 'text-error' : action.priority_band === 'High' ? 'text-secondary' : 'text-primary'
                                        }`}>
                                            {action.priority_band}
                                        </div>
                                    </div>
                                    
                                    {actionType !== 'Monitoring Only' && (
                                        <div className="col-span-2 mt-2">
                                            <button className={`w-full py-2.5 rounded font-bold transition-colors cursor-pointer text-sm uppercase tracking-widest shadow-md ${isCritical ? 'bg-error text-on-error hover:bg-[#ff897d]' : 'bg-primary text-on-primary hover:bg-[#b0d2ff]'}`}>
                                                {actionType.includes('Patrol') ? 'Deploy Patrol' : actionType.includes('Sweep') ? 'Initiate Sweep' : 'Execute Action'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default EnforcementAdvisor;
