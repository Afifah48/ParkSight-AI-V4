"""
pages/4_Risk_Forecast.py
=========================
Prototype: Illegal Parking Risk Prediction Engine
Predicts future hotspot risk using RandomForestRegressor.
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
import streamlit as st

# ---------------------------------------------------------------------------
# Path bootstrap
# ---------------------------------------------------------------------------
_PAGE_DIR     = Path(__file__).resolve().parent
_PROJECT_ROOT = _PAGE_DIR.parent
if str(_PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(_PROJECT_ROOT))

from src.data_service import get_priority_hotspots

# ---------------------------------------------------------------------------
# Page config
# ---------------------------------------------------------------------------
st.set_page_config(
    page_title="Risk Forecast | AI Parking Intelligence",
    page_icon="🔮",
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
            <div style="font-size:2rem;">🔮</div>
            <div style="font-size:1rem;font-weight:700;color:#f0f6fc;">AI Parking Intelligence</div>
            <div style="font-size:0.7rem;color:#58a6ff;letter-spacing:0.1em;
                        text-transform:uppercase;margin-top:4px;">Risk Forecast</div>
        </div>
        <hr style="border:none;border-top:1px solid #30363d;margin:0 0 14px;">
        """,
        unsafe_allow_html=True,
    )
    st.markdown("**NAVIGATION**")
    st.page_link("app.py",                  label="🏠 Home")
    st.page_link("pages/1_Command_Center.py", label="📊 Command Center")
    st.page_link("pages/2_Action_Center.py", label="⚡ Action Center")
    st.page_link("pages/3_City_Risk_Map.py",  label="🗺️ City Risk Map")
    st.page_link("pages/4_Risk_Forecast.py", label="🔮 Risk Forecast")
    st.page_link("pages/5_Resource_Optimizer.py", label="🎯 Resource Optimizer")
    st.page_link("pages/6_AI_Enforcement_Advisor.py", label="🤖 Enforcement Advisor")


# ---------------------------------------------------------------------------
# Page header
# ---------------------------------------------------------------------------
st.markdown(
    """
    <div style="padding:8px 0 4px;">
        <h1 style="font-size:2rem;font-weight:700;color:#f0f6fc;margin:0;">
            🔮 Risk Forecast Engine
        </h1>
        <p style="color:#8b949e;font-size:0.92rem;margin:4px 0 0;">
            Illegal Parking Risk Prediction Pipeline
        </p>
    </div>
    <hr style="border:none;border-top:1px solid #30363d;margin:12px 0 24px;">
    """,
    unsafe_allow_html=True,
)

# ---------------------------------------------------------------------------
# ML Pipeline
# ---------------------------------------------------------------------------
@st.cache_data
def build_and_predict_risk():
    # Load actual project data (Priority Hotspots already merges PCIS, offenders, etc.)
    df = get_priority_hotspots(top_n=701).copy()
    
    # Feature Engineering (Historical Growth Rate)
    df['growth_rate'] = np.where(df['mean_weekly_prior'] > 0,
                                 (df['mean_weekly_recent'] - df['mean_weekly_prior']) / df['mean_weekly_prior'],
                                 0)
    
    # Handle NaNs or Infinity
    df.replace([np.inf, -np.inf], 0, inplace=True)
    df.fillna(0, inplace=True)
    
    features = ['pcis_score', 'violation_count', 'repeat_vehicle_count', 
                'drift_score', 'severity_norm', 'growth_rate']
    
    X = df[features]
    
    # Generate Synthetic Labels because actual 'future_risk_score' target does not exist in historical data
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
    
    # Train RandomForestRegressor
    model = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42)
    model.fit(X, y)
    
    # Evaluate Performance
    preds = model.predict(X)
    metrics = {
        'r2': r2_score(y, preds),
        'mae': mean_absolute_error(y, preds),
        'rmse': np.sqrt(mean_squared_error(y, preds))
    }
    
    # Forecast
    df['Predicted Risk'] = preds
    df['Current Risk'] = df['priority_score']
    
    # Categories: 0-25 Low | 26-50 Medium | 51-75 High | 76-100 Critical
    df['Risk Category'] = pd.cut(df['Predicted Risk'], 
                                 bins=[-1, 25, 50, 75, 101], 
                                 labels=['Low', 'Medium', 'High', 'Critical'])
    
    df['Risk Diff'] = df['Predicted Risk'] - df['Current Risk']
    
    # Trend Logic: >10 Escalating | <-10 Improving | Else Stable
    def determine_trend(diff):
        if diff > 10:
            return "Escalating"
        elif diff < -10:
            return "Improving"
        else:
            return "Stable"
            
    df['Trend'] = df['Risk Diff'].apply(determine_trend)
    
    return df, model, metrics, features

with st.spinner("Training Random Forest model & generating predictions..."):
    risk_df, trained_model, model_metrics, model_features = build_and_predict_risk()

# ---------------------------------------------------------------------------
# Download Predictions CSV
# ---------------------------------------------------------------------------
col1, col2 = st.columns([8, 2])
with col2:
    csv_data = risk_df[['hotspot_name', 'police_station', 'Current Risk', 'Predicted Risk', 'Risk Category', 'Trend']].to_csv(index=False).encode('utf-8')
    st.download_button(
        label="📥 Download Predictions CSV",
        data=csv_data,
        file_name='future_risk_forecast.csv',
        mime='text/csv',
        use_container_width=True
    )

# ---------------------------------------------------------------------------
# Trend Analysis Cards
# ---------------------------------------------------------------------------
st.markdown('<div class="section-header">TREND ANALYSIS</div>', unsafe_allow_html=True)

escalating_count = len(risk_df[risk_df['Trend'] == 'Escalating'])
improving_count = len(risk_df[risk_df['Trend'] == 'Improving'])
critical_future = len(risk_df[risk_df['Risk Category'] == 'Critical'])
avg_future_risk = risk_df['Predicted Risk'].mean()
avg_current_risk = risk_df['Current Risk'].mean()

k1, k2, k3, k4 = st.columns(4)
with k1:
    st.metric("Avg Predicted Risk", f"{avg_future_risk:.1f}", f"{(avg_future_risk - avg_current_risk):.1f} vs Current", delta_color="inverse")
with k2:
    st.metric("Escalating Hotspots", f"{escalating_count}", "Predicted > Current + 10", delta_color="inverse")
with k3:
    st.metric("Improving Hotspots", f"{improving_count}", "Predicted < Current - 10")
with k4:
    st.metric("Future Critical Zones", f"{critical_future}", "Risk Score > 75")

st.markdown("<br>", unsafe_allow_html=True)

# ---------------------------------------------------------------------------
# Visualizations Row 1
# ---------------------------------------------------------------------------
c1, c2 = st.columns([1, 1], gap="large")

with c1:
    st.markdown('<div class="section-header">CURRENT VS PREDICTED RISK</div>', unsafe_allow_html=True)
    fig_scatter = px.scatter(
        risk_df,
        x='Current Risk',
        y='Predicted Risk',
        color='Risk Category',
        hover_data=['hotspot_name', 'police_station'],
        color_discrete_map={'Critical': '#ff6b6b', 'High': '#ffa94d', 'Medium': '#ffd43b', 'Low': '#69db7c'},
        opacity=0.7
    )
    # Add diagonal line for no change
    fig_scatter.add_shape(type="line", x0=0, y0=0, x1=100, y1=100,
                          line=dict(color="#8b949e", width=2, dash="dash"))
    fig_scatter.update_layout(
        paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(13,17,23,0.6)",
        font=dict(color="#8b949e"),
        xaxis=dict(title="Current Risk Score", gridcolor="#21262d"),
        yaxis=dict(title="Predicted Future Risk Score", gridcolor="#21262d"),
        margin=dict(l=0, r=0, t=10, b=0)
    )
    st.plotly_chart(fig_scatter, use_container_width=True)

with c2:
    st.markdown('<div class="section-header">FUTURE RISK DISTRIBUTION</div>', unsafe_allow_html=True)
    fig_hist = px.histogram(
        risk_df,
        x='Predicted Risk',
        nbins=30,
        color='Risk Category',
        color_discrete_map={'Critical': '#ff6b6b', 'High': '#ffa94d', 'Medium': '#ffd43b', 'Low': '#69db7c'}
    )
    fig_hist.update_layout(
        paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(13,17,23,0.6)",
        font=dict(color="#8b949e"),
        xaxis=dict(title="Predicted Risk Score", gridcolor="#21262d"),
        yaxis=dict(title="Number of Hotspots", gridcolor="#21262d"),
        margin=dict(l=0, r=0, t=10, b=0),
        barmode='stack'
    )
    st.plotly_chart(fig_hist, use_container_width=True)

# ---------------------------------------------------------------------------
# Visualizations Row 2
# ---------------------------------------------------------------------------
st.markdown("<br>", unsafe_allow_html=True)
m1, m2 = st.columns([1, 1], gap="large")

with m1:
    st.markdown('<div class="section-header">FEATURE IMPORTANCE</div>', unsafe_allow_html=True)
    
    importances = trained_model.feature_importances_
    
    fig_importance = go.Figure(go.Bar(
        x=importances,
        y=model_features,
        orientation='h',
        marker=dict(color='#58a6ff')
    ))
    fig_importance.update_layout(
        paper_bgcolor="rgba(0,0,0,0)", plot_bgcolor="rgba(13,17,23,0.6)",
        font=dict(color="#8b949e"),
        xaxis=dict(title="Importance Weight", gridcolor="#21262d"),
        yaxis=dict(autorange="reversed"),
        margin=dict(l=0, r=0, t=10, b=0),
        height=250
    )
    st.plotly_chart(fig_importance, use_container_width=True)

with m2:
    st.markdown('<div class="section-header">MODEL PERFORMANCE METRICS</div>', unsafe_allow_html=True)
    
    st.markdown(
        f"""
        <div style="background:rgba(22,27,34,0.9);border:1px solid #30363d;
                    border-radius:12px;padding:20px;height:250px;">
            <div style="display:flex; justify-content:space-between; margin-bottom:15px;">
                <span style="color:#8b949e;font-size:0.9rem;">R² Score</span>
                <span style="color:#69db7c;font-weight:700;font-size:1.1rem;">{{model_metrics['r2']:.4f}}</span>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:15px;">
                <span style="color:#8b949e;font-size:0.9rem;">Mean Absolute Error (MAE)</span>
                <span style="color:#f0f6fc;font-weight:700;font-size:1.1rem;">{{model_metrics['mae']:.2f}} pts</span>
            </div>
            <div style="display:flex; justify-content:space-between; margin-bottom:15px;">
                <span style="color:#8b949e;font-size:0.9rem;">Root Mean Squared Error (RMSE)</span>
                <span style="color:#f0f6fc;font-weight:700;font-size:1.1rem;">{{model_metrics['rmse']:.2f}} pts</span>
            </div>
            <div style="display:flex; justify-content:space-between;">
                <span style="color:#8b949e;font-size:0.9rem;">Algorithm</span>
                <span style="color:#58a6ff;font-weight:700;font-size:1.0rem;">RandomForestRegressor</span>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

# ---------------------------------------------------------------------------
# Data Tables
# ---------------------------------------------------------------------------
st.markdown("<br>", unsafe_allow_html=True)
st.markdown('<div class="section-header">TOP 10 CRITICAL FUTURE HOTSPOTS</div>', unsafe_allow_html=True)

top_10 = risk_df.sort_values(by='Predicted Risk', ascending=False).head(10)
display_cols = ['hotspot_name', 'police_station', 'Current Risk', 'Predicted Risk', 'Risk Category', 'Trend']

st.dataframe(
    top_10[display_cols],
    use_container_width=True,
    hide_index=True,
    column_config={
        "hotspot_name": st.column_config.TextColumn("Hotspot Name", width="large"),
        "police_station": st.column_config.TextColumn("Station", width="medium"),
        "Current Risk": st.column_config.NumberColumn("Current Risk", format="%.1f"),
        "Predicted Risk": st.column_config.NumberColumn("Predicted Risk", format="%.1f"),
        "Risk Category": st.column_config.TextColumn("Category"),
        "Trend": st.column_config.TextColumn("Trend Indicator"),
    }
)

st.markdown("<br>", unsafe_allow_html=True)
with st.expander("📊 Full Risk Ranking Table (All Hotspots)"):
    st.dataframe(
        risk_df.sort_values(by='Predicted Risk', ascending=False)[display_cols],
        use_container_width=True,
        hide_index=True,
        column_config={
            "hotspot_name": st.column_config.TextColumn("Hotspot Name", width="large"),
            "police_station": st.column_config.TextColumn("Station", width="medium"),
            "Current Risk": st.column_config.NumberColumn("Current Risk", format="%.1f"),
            "Predicted Risk": st.column_config.NumberColumn("Predicted Risk", format="%.1f"),
            "Risk Category": st.column_config.TextColumn("Category"),
            "Trend": st.column_config.TextColumn("Trend Indicator"),
        }
    )
