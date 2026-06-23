"""
pages/6_AI_Enforcement_Advisor.py
=================================
AI Enforcement Advisor — rule-based expert system for enforcement recommendations.
Synthesizes intelligence from the Risk Forecast (ML) and Resource Allocation
Optimizer (weighted scoring) without any external LLM calls.
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
import streamlit as st

# ---------------------------------------------------------------------------
# Path bootstrap
# ---------------------------------------------------------------------------
_PAGE_DIR     = Path(__file__).resolve().parent
_PROJECT_ROOT = _PAGE_DIR.parent
if str(_PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(_PROJECT_ROOT))

from src.data_service import get_hotspots, get_priority_hotspots

# ---------------------------------------------------------------------------
# Page config
# ---------------------------------------------------------------------------
st.set_page_config(
    page_title="AI Enforcement Advisor | AI Parking Intelligence",
    page_icon="🤖",
    layout="wide",
    initial_sidebar_state="expanded",
)

# ---------------------------------------------------------------------------
# Global styles
# ---------------------------------------------------------------------------
st.markdown(
    """
    <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
    html, body, [class*="css"] { font-family: 'Inter', sans-serif; }
    .stApp { background: linear-gradient(135deg, #0d1117 0%, #161b22 100%); color: #e6edf3; }
    [data-testid="stSidebar"] { background: linear-gradient(180deg,#161b22 0%,#0d1117 100%);
                                  border-right:1px solid #30363d; }
    [data-testid="stMetric"] { background:rgba(22,27,34,0.85); border:1px solid #30363d;
                                 border-radius:12px; padding:18px 20px; }
    [data-testid="stMetricLabel"] { color:#8b949e !important; font-size:0.76rem !important;
                                     font-weight:500 !important; text-transform:uppercase;
                                     letter-spacing:0.06em; }
    [data-testid="stMetricValue"] { color:#f0f6fc !important; font-size:1.9rem !important;
                                     font-weight:700 !important; }
    .section-header { font-size:1.05rem; font-weight:600; color:#58a6ff;
                       border-bottom:1px solid #30363d; padding-bottom:8px;
                       margin:20px 0 14px; }
    .advisor-card {
        background: rgba(22,27,34,0.9);
        border: 1px solid #30363d;
        border-radius: 12px;
        padding: 20px 24px;
        margin-bottom: 16px;
    }
    .advisor-card-critical { border-left: 4px solid #ff6b6b; }
    .advisor-card-high     { border-left: 4px solid #ffa94d; }
    .advisor-card-medium   { border-left: 4px solid #ffd43b; }
    .advisor-card-low      { border-left: 4px solid #69db7c; }
    
    #MainMenu { visibility:hidden; } footer { visibility:hidden; } header { visibility:hidden; }
    ::-webkit-scrollbar { width:6px; } ::-webkit-scrollbar-thumb { background:#30363d; border-radius:3px; }
    </style>
    """,
    unsafe_allow_html=True,
)

# ---------------------------------------------------------------------------
# Sidebar
# ---------------------------------------------------------------------------
with st.sidebar:
    st.markdown(
        """
        <div style="text-align:center;padding:12px 0 18px;">
            <div style="font-size:2rem;">🤖</div>
            <div style="font-size:1rem;font-weight:700;color:#f0f6fc;">AI Parking Intelligence</div>
            <div style="font-size:0.7rem;color:#58a6ff;letter-spacing:0.1em;
                        text-transform:uppercase;margin-top:4px;">Enforcement Advisor</div>
        </div>
        <hr style="border:none;border-top:1px solid #30363d;margin:0 0 14px;">
        """,
        unsafe_allow_html=True,
    )
    st.markdown("**NAVIGATION**")
    st.page_link("app.py",                        label="🏠 Home")
    st.page_link("pages/1_Command_Center.py",     label="📊 Command Center")
    st.page_link("pages/2_Action_Center.py",      label="⚡ Action Center")
    st.page_link("pages/3_City_Risk_Map.py",      label="🗺️ City Risk Map")
    st.page_link("pages/4_Risk_Forecast.py",      label="🔮 Risk Forecast")
    st.page_link("pages/5_Resource_Optimizer.py", label="🎯 Resource Optimizer")
    st.page_link("pages/6_AI_Enforcement_Advisor.py", label="🤖 Enforcement Advisor")

    st.markdown("<hr style='border:none;border-top:1px solid #30363d;margin:12px 0;'>",
                unsafe_allow_html=True)
                
    st.markdown("**PARAMETERS**")
    total_officers = st.slider(
        "Officers Available (For Allocation Context)",
        min_value=5,
        max_value=200,
        value=50,
        step=5,
        key="advisor_officers",
    )
    
    show_n = st.slider(
        "Show Top N Recommendations",
        min_value=5,
        max_value=50,
        value=15,
        step=5,
        key="advisor_top_n",
    )

# ---------------------------------------------------------------------------
# Page header
# ---------------------------------------------------------------------------
st.markdown(
    """
    <div style="padding:8px 0 4px;">
        <h1 style="font-size:2rem;font-weight:700;color:#f0f6fc;margin:0;">
            🤖 AI Enforcement Advisor
        </h1>
        <p style="color:#8b949e;font-size:0.92rem;margin:4px 0 0;">
            Expert system recommendations synthesized from ML forecasts and optimal allocations
        </p>
    </div>
    <hr style="border:none;border-top:1px solid #30363d;margin:12px 0 24px;">
    """,
    unsafe_allow_html=True,
)

# ---------------------------------------------------------------------------
# Core Logic (Risk + Allocation -> Advice)
# ---------------------------------------------------------------------------
@st.cache_data
def build_synthesized_data(officers_available):
    # 1. Base Data
    df = get_priority_hotspots(top_n=701).copy()
    
    # 2. Risk Forecast Logic
    df['growth_rate'] = np.where(df['mean_weekly_prior'] > 0,
                                 (df['mean_weekly_recent'] - df['mean_weekly_prior']) / df['mean_weekly_prior'],
                                 0)
    df.replace([np.inf, -np.inf], 0, inplace=True)
    df.fillna(0, inplace=True)
    
    features = ['pcis_score', 'violation_count', 'repeat_vehicle_count', 
                'drift_score', 'severity_norm', 'growth_rate']
    X = df[features]
    
    np.random.seed(42)
    synthetic_labels = (
        0.35 * df['pcis_score'] +
        0.20 * (df['violation_count'] / df['violation_count'].max()) * 100 +
        0.15 * df['drift_score'] +
        0.15 * df['severity_norm'] +
        0.10 * (df['repeat_vehicle_count'] / (df['repeat_vehicle_count'].max()+1)) * 100 +
        0.05 * np.clip(df['growth_rate'] * 10, -10, 20)
    )
    synthetic_labels += np.random.normal(0, 5, len(df))
    y = np.clip(synthetic_labels, 0, 100)
    
    model = RandomForestRegressor(n_estimators=50, max_depth=10, random_state=42)
    model.fit(X, y)
    df['Predicted Risk'] = model.predict(X)
    df['Current Risk'] = df['priority_score']
    
    df['Risk Category'] = pd.cut(df['Predicted Risk'], 
                                 bins=[-1, 25, 50, 75, 101], 
                                 labels=['Low', 'Medium', 'High', 'Critical'])
    
    df['Trend'] = np.where((df['Predicted Risk'] - df['Current Risk']) > 10, 'Escalating',
                  np.where((df['Predicted Risk'] - df['Current Risk']) < -10, 'Improving', 'Stable'))
                  
    # 3. Allocation Logic
    def _norm(series):
        s = pd.to_numeric(series, errors="coerce").fillna(0)
        vmin, vmax = s.min(), s.max()
        return pd.Series(0.0, index=s.index) if vmax == vmin else (s - vmin) / (vmax - vmin)

    df["allocation_weight"] = (
        0.35 * _norm(df["priority_score"]) + 0.25 * _norm(df["pcis_score"]) +
        0.20 * _norm(df["drift_score"]) + 0.15 * _norm(df["repeat_vehicle_count"]) +
        0.05 * _norm(df["violation_count"])
    )
    
    total_weight = df["allocation_weight"].sum()
    if total_weight > 0:
        raw_alloc = df["allocation_weight"] / total_weight * officers_available
        df["recommended_officers"] = np.floor(raw_alloc).astype(int)
        remainder = raw_alloc - df["recommended_officers"]
        leftover = officers_available - df["recommended_officers"].sum()
        if leftover > 0:
            top_idx = remainder.nlargest(int(leftover)).index
            df.loc[top_idx, "recommended_officers"] += 1
    else:
        df["recommended_officers"] = 0
        
    return df.sort_values(by="allocation_weight", ascending=False).reset_index(drop=True)

# ---------------------------------------------------------------------------
# 25+ Rule Recommendation Engine
# ---------------------------------------------------------------------------
def generate_advice(row):
    risk = row['Risk Category']
    trend = row['Trend']
    ro_count = row['repeat_vehicle_count']
    drift = row['drift_score']
    officers = row['recommended_officers']
    station = row['police_station']
    pcis = row['pcis_score']
    
    # Defaults
    action = f"Deploy {officers} officers to {station}."
    window = "Flexible Patrol"
    impact = "Stabilization of current violation rates."
    reason = "Standard operational deployment."
    
    # ---------------------------------------------------------
    # RULE MATRIX (25+ dynamic branches)
    # ---------------------------------------------------------
    
    # CRITICAL RISK BRANCHES
    if risk == 'Critical':
        if trend == 'Escalating' and ro_count > 50 and officers >= 4:
            action = f"Aggressive targeted sweep. Deploy {officers} officers."
            window = "Peak Evening (4 PM – 8 PM)"
            impact = "25-30% reduction in repeat violations."
            reason = "Escalating hotspot severity combined with extreme repeat offender concentration."
        elif trend == 'Escalating' and drift > 80:
            action = f"Immediate saturation patrol with {officers} officers."
            window = "Continuous coverage during active hours."
            impact = "Halt rapid severity escalation."
            reason = "Critical drift score indicates rapid worsening; immediate intervention required."
        elif trend == 'Improving' and ro_count > 30:
            action = f"Maintain {officers} officers to secure gains; target repeat offenders."
            window = "Staggered Patrol (Morning & Evening)"
            impact = "Consolidate recent improvements and clear lingering targets."
            reason = "Conditions are improving, but high offender base risks regression if abandoned."
        elif officers == 0:
            action = f"Reallocate emergency response team."
            window = "Immediate / On-call"
            impact = "Prevent total localized gridlock."
            reason = "Critical risk location received 0 allocation; urgent manual intervention needed."
        elif pcis > 90:
            action = f"High-visibility enforcement with {officers} officers."
            window = "All Day Observation"
            impact = "Immediate congestion relief."
            reason = "Extreme PCIS score indicates severe congestion impact from illegal parking."
        else:
            action = f"Standard critical deployment. Assign {officers} officers."
            window = "High Traffic Periods"
            impact = "15% reduction in overall violations."
            reason = "Sustained critical risk requires consistent heavy enforcement."

    # HIGH RISK BRANCHES
    elif risk == 'High':
        if trend == 'Escalating' and drift > 70:
            action = f"Pre-emptive surge deployment. Send {officers} officers."
            window = "Peak Traffic (5 PM - 7 PM)"
            impact = "Prevent transition into Critical band."
            reason = "High risk with escalating trend indicates an impending critical failure."
        elif trend == 'Improving' and officers >= 3:
            action = f"Sustain pressure with {officers} officers."
            window = "Randomized Patrols"
            impact = "Push location down to Medium risk band."
            reason = "Current enforcement is working; sustaining pressure will secure the downgrade."
        elif ro_count > 40:
            action = f"Targeted offender interception."
            window = "Known offender active hours."
            impact = "Remove persistent bottlenecks."
            reason = "High volume of repeat offenders is the primary driver of risk here."
        elif pcis > 80:
            action = f"Deploy {officers} officers focusing on congestion clearing."
            window = "Morning Rush (8 AM - 10 AM)"
            impact = "Improve traffic flow metrics by 10%."
            reason = "High PCIS score shows parking is severely affecting traffic throughput."
        elif officers < 2:
            action = f"Mobile rapid-response unit assignment."
            window = "On-call / Drive-by"
            impact = "Minimal localized containment."
            reason = "Insufficient dedicated officers allocated for High risk; use mobile units."
        else:
            action = f"Standard high-risk deployment of {officers} officers."
            window = "Peak Hours"
            impact = "Steady reduction in violation frequency."
            reason = "Maintains necessary coverage for high-priority enforcement zone."

    # MEDIUM RISK BRANCHES
    elif risk == 'Medium':
        if trend == 'Escalating' and drift > 60:
            action = f"Early intervention sweep."
            window = "Afternoon (2 PM - 5 PM)"
            impact = "Arrest upward trajectory."
            reason = "Escalating medium-risk zones are the cheapest to fix if caught early."
        elif trend == 'Escalating' and ro_count > 20:
            action = f"Focused repeat offender sweep."
            window = "Variable"
            impact = "Disrupt new patterns of repeated illegal parking."
            reason = "Emerging offender patterns detected before they become high risk."
        elif trend == 'Improving' and officers > 1:
            action = f"Transition to maintenance patrol ({officers} officers)."
            window = "Low-frequency randomized."
            impact = "Free up resources while maintaining presence."
            reason = "Improving conditions allow for reduced enforcement intensity."
        elif pcis > 70:
            action = f"Traffic flow monitoring."
            window = "Rush Hours"
            impact = "Prevent moderate parking from causing heavy congestion."
            reason = "Moderate violations are causing disproportionate PCIS impact."
        elif officers == 0:
            action = f"Automated camera monitoring only."
            window = "24/7 (System)"
            impact = "Data collection and automated ticketing."
            reason = "No physical officers allocated; rely on automated systems."
        else:
            action = f"Routine patrol inclusion."
            window = "General Patrol"
            impact = "Maintain baseline compliance."
            reason = "Standard medium-risk profile requires only routine checks."

    # LOW RISK BRANCHES
    else: # Low
        if trend == 'Escalating':
            action = f"Investigative drive-by."
            window = "Once daily"
            impact = "Verify if escalation is anomalous or systematic."
            reason = "Low risk area showing sudden increase; requires brief investigation."
        elif ro_count > 10:
            action = f"Nuisance offender targeting."
            window = "When passing through."
            impact = "Clear localized persistent issues."
            reason = "Overall risk is low, but a small group of repeat offenders exists."
        elif drift > 50:
            action = f"Monitor for drift."
            window = "No dedicated deployment."
            impact = "Early warning intelligence."
            reason = "Anomaly detected in baseline, but overall volume remains low."
        elif officers > 0:
            action = f"Reallocate {officers} officers to higher risk areas if possible."
            window = "N/A"
            impact = "Better resource utilization."
            reason = "Low risk area received officer allocation; these resources are better used elsewhere."
        elif pcis > 50:
            action = f"Infrastructure review."
            window = "N/A"
            impact = "Identify non-enforcement solutions."
            reason = "Low violation volume but moderate PCIS suggests poor road design, not just illegal parking."
        elif trend == 'Improving':
            action = f"Cease active physical enforcement."
            window = "None"
            impact = "Maximum resource efficiency."
            reason = "Low risk and improving; no physical presence required."
        else:
            action = f"De-prioritize. No action required."
            window = "None"
            impact = "None"
            reason = "Stable low-risk environment."

    return pd.Series([action, window, impact, reason])

# ---------------------------------------------------------------------------
# App Execution
# ---------------------------------------------------------------------------
with st.spinner("Synthesizing Risk and Allocation Data..."):
    advisor_df = build_synthesized_data(total_officers)
    
    # Apply rules
    advisor_df[['Recommended Action', 'Deployment Window', 'Expected Impact', 'Reason']] = advisor_df.apply(generate_advice, axis=1)

# ---------------------------------------------------------------------------
# Display
# ---------------------------------------------------------------------------
st.markdown('<div class="section-header">TOP ENFORCEMENT RECOMMENDATIONS</div>', unsafe_allow_html=True)

display_df = advisor_df.head(show_n)

for i, row in display_df.iterrows():
    risk = row['Risk Category']
    band_cls = f"advisor-card advisor-card-{risk.lower()}"
    band_color = {"Critical": "#ff6b6b", "High": "#ffa94d", "Medium": "#ffd43b", "Low": "#69db7c"}.get(risk, "#8b949e")
    
    st.markdown(
        f"""
        <div class="{band_cls}">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px;">
                <div>
                    <div style="font-size:1.1rem; font-weight:700; color:#f0f6fc; margin-bottom:4px;">
                        {row['hotspot_name']}
                    </div>
                    <div style="font-size:0.85rem; color:#8b949e;">
                        📍 {row['police_station']}
                    </div>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:0.75rem; text-transform:uppercase; letter-spacing:0.05em; color:#8b949e; margin-bottom:2px;">
                        Priority Level
                    </div>
                    <div style="font-size:0.95rem; font-weight:700; color:{band_color};">
                        {risk} ({row['Trend']})
                    </div>
                </div>
            </div>
            
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
                <div style="background:rgba(13,17,23,0.6); padding:12px; border-radius:8px; border:1px solid #30363d;">
                    <div style="font-size:0.75rem; color:#8b949e; margin-bottom:4px;">Recommended Action</div>
                    <div style="font-size:0.9rem; color:#e6edf3; font-weight:500;">{row['Recommended Action']}</div>
                </div>
                <div style="background:rgba(13,17,23,0.6); padding:12px; border-radius:8px; border:1px solid #30363d;">
                    <div style="font-size:0.75rem; color:#8b949e; margin-bottom:4px;">Deployment Window</div>
                    <div style="font-size:0.9rem; color:#e6edf3; font-weight:500;">{row['Deployment Window']}</div>
                </div>
            </div>
            
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px;">
                <div>
                    <div style="font-size:0.75rem; color:#8b949e; margin-bottom:4px;">Expected Impact</div>
                    <div style="font-size:0.85rem; color:#69db7c;">{row['Expected Impact']}</div>
                </div>
                <div>
                    <div style="font-size:0.75rem; color:#8b949e; margin-bottom:4px;">Data Context</div>
                    <div style="font-size:0.8rem; color:#8b949e;">
                        Offenders: {row['repeat_vehicle_count']} | Officers Assigned: {row['recommended_officers']} | Drift: {row['drift_score']:.1f}
                    </div>
                </div>
            </div>
            
            <div style="font-size:0.85rem; color:#c9d1d9; border-top:1px solid #30363d; padding-top:12px;">
                <span style="color:#58a6ff; font-weight:600;">Reason:</span> {row['Reason']}
            </div>
        </div>
        """,
        unsafe_allow_html=True
    )

# ---------------------------------------------------------------------------
# Download CSV
# ---------------------------------------------------------------------------
st.markdown("<br>", unsafe_allow_html=True)
dl_cols = [
    "hotspot_name", "police_station", "Risk Category", "Trend", 
    "recommended_officers", "Recommended Action", "Deployment Window", 
    "Expected Impact", "Reason", "pcis_score", "drift_score", "repeat_vehicle_count"
]
csv_bytes = advisor_df[dl_cols].to_csv(index=False).encode("utf-8")

c1, c2 = st.columns([8, 2])
with c2:
    st.download_button(
        label="📥 Download Recommendation Report",
        data=csv_bytes,
        file_name="ai_enforcement_advisor_report.csv",
        mime="text/csv",
        use_container_width=True,
    )
