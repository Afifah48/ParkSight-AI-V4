"""
pages/5_Resource_Optimizer.py
==============================
AI Resource Allocation Optimizer — weighted-score based officer distribution
across enforcement hotspots using real project datasets.

Optimization approach (NO machine learning):
    allocation_weight =
        0.35 × Predicted Risk (priority_score normalised)
      + 0.25 × PCIS Score (normalised)
      + 0.20 × Emerging Threat Score (drift_score normalised)
      + 0.15 × Repeat Offender Count (repeat_vehicle_count normalised)
      + 0.05 × Hotspot Density (violation_count normalised)

Officers are allocated proportionally based on each hotspot's share of the
total allocation weight.
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st

# ---------------------------------------------------------------------------
# Path bootstrap
# ---------------------------------------------------------------------------
_PAGE_DIR     = Path(__file__).resolve().parent
_PROJECT_ROOT = _PAGE_DIR.parent
if str(_PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(_PROJECT_ROOT))

from src.data_service import get_hotspots

# ---------------------------------------------------------------------------
# Page config
# ---------------------------------------------------------------------------
st.set_page_config(
    page_title="Resource Optimizer | AI Parking Intelligence",
    page_icon="🎯",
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
            <div style="font-size:2rem;">🎯</div>
            <div style="font-size:1rem;font-weight:700;color:#f0f6fc;">AI Parking Intelligence</div>
            <div style="font-size:0.7rem;color:#58a6ff;letter-spacing:0.1em;
                        text-transform:uppercase;margin-top:4px;">Resource Optimizer</div>
        </div>
        <hr style="border:none;border-top:1px solid #30363d;margin:0 0 14px;">
        """,
        unsafe_allow_html=True,
    )
    st.markdown("**NAVIGATION**")
    st.page_link("app.py",                       label="🏠 Home")
    st.page_link("pages/1_Command_Center.py",    label="📊 Command Center")
    st.page_link("pages/2_Action_Center.py",     label="⚡ Action Center")
    st.page_link("pages/3_City_Risk_Map.py",     label="🗺️ City Risk Map")
    st.page_link("pages/4_Risk_Forecast.py",     label="🔮 Risk Forecast")
    st.page_link("pages/5_Resource_Optimizer.py", label="🎯 Resource Optimizer")
    st.page_link("pages/6_AI_Enforcement_Advisor.py", label="🤖 Enforcement Advisor")


    st.markdown("<hr style='border:none;border-top:1px solid #30363d;margin:12px 0;'>",
                unsafe_allow_html=True)

    st.markdown("**PARAMETERS**")
    total_officers = st.slider(
        "Total Officers Available",
        min_value=5,
        max_value=200,
        value=50,
        step=5,
        key="ro_officers",
        help="Total patrol officers available for deployment across the city.",
    )

    top_n_display = st.slider(
        "Show Top N Hotspots",
        min_value=10,
        max_value=100,
        value=30,
        step=5,
        key="ro_top_n",
        help="Number of top-ranked hotspots to display in the allocation table.",
    )

    st.markdown(
        "<div style='font-size:0.72rem;color:#444d56;margin-top:12px;'>"
        "Officers are distributed using weighted scoring across all 701 hotspots. "
        "Only hotspots receiving ≥1 officer are shown.</div>",
        unsafe_allow_html=True,
    )

# ---------------------------------------------------------------------------
# Page header
# ---------------------------------------------------------------------------
st.markdown(
    """
    <div style="padding:8px 0 4px;">
        <h1 style="font-size:2rem;font-weight:700;color:#f0f6fc;margin:0;">
            🎯 AI Resource Allocation Optimizer
        </h1>
        <p style="color:#8b949e;font-size:0.92rem;margin:4px 0 0;">
            Weighted-score officer distribution across 701 enforcement hotspots
        </p>
    </div>
    <hr style="border:none;border-top:1px solid #30363d;margin:12px 0 24px;">
    """,
    unsafe_allow_html=True,
)

# ---------------------------------------------------------------------------
# Optimization engine
# ---------------------------------------------------------------------------
@st.cache_data
def load_hotspot_data():
    """Load all 701 hotspots with merged PCIS, drift, and offender data."""
    return get_hotspots()


def run_allocation(df: pd.DataFrame, officers: int) -> pd.DataFrame:
    """
    Compute weighted allocation scores and distribute officers proportionally.

    Weight formula:
        0.35 × priority_score (normalised)
      + 0.25 × pcis_score (normalised)
      + 0.20 × drift_score (normalised)
      + 0.15 × repeat_vehicle_count (normalised)
      + 0.05 × violation_count (normalised)
    """
    result = df.copy()

    # --- Normalise each component to 0–1 range ---
    def _norm(series: pd.Series) -> pd.Series:
        s = pd.to_numeric(series, errors="coerce").fillna(0)
        vmin, vmax = s.min(), s.max()
        if vmax == vmin:
            return pd.Series(0.0, index=s.index)
        return (s - vmin) / (vmax - vmin)

    result["norm_priority"]  = _norm(result["priority_score"])
    result["norm_pcis"]      = _norm(result["pcis_score"])
    result["norm_drift"]     = _norm(result["drift_score"])
    result["norm_repeat"]    = _norm(result["repeat_vehicle_count"])
    result["norm_density"]   = _norm(result["violation_count"])

    # --- Weighted allocation score ---
    result["allocation_weight"] = (
        0.35 * result["norm_priority"]
      + 0.25 * result["norm_pcis"]
      + 0.20 * result["norm_drift"]
      + 0.15 * result["norm_repeat"]
      + 0.05 * result["norm_density"]
    )

    # --- Allocation percentage (share of total weight) ---
    total_weight = result["allocation_weight"].sum()
    if total_weight == 0:
        result["allocation_pct"] = 0.0
        result["recommended_officers"] = 0
    else:
        result["allocation_pct"] = (
            result["allocation_weight"] / total_weight * 100
        )
        # Proportional officer distribution (fractional → rounded)
        raw_alloc = result["allocation_weight"] / total_weight * officers
        result["recommended_officers"] = np.floor(raw_alloc).astype(int)

        # Distribute remaining officers by largest fractional remainder
        remainder = raw_alloc - result["recommended_officers"]
        leftover  = officers - result["recommended_officers"].sum()
        if leftover > 0:
            top_idx = remainder.nlargest(int(leftover)).index
            result.loc[top_idx, "recommended_officers"] += 1

    # --- Impact score (allocation_weight × officers assigned) ---
    result["impact_score"] = (
        result["allocation_weight"] * result["recommended_officers"]
    )
    max_impact = result["impact_score"].max()
    if max_impact > 0:
        result["impact_score"] = (result["impact_score"] / max_impact * 100).round(1)

    # --- Priority rank ---
    result = result.sort_values("allocation_weight", ascending=False).reset_index(drop=True)
    result["priority_rank"] = range(1, len(result) + 1)

    return result


# ---------------------------------------------------------------------------
# Run optimization
# ---------------------------------------------------------------------------
with st.spinner("Loading hotspot intelligence & computing allocations…"):
    all_hotspots = load_hotspot_data()
    allocation_df = run_allocation(all_hotspots, total_officers)

# Only show hotspots that received officers
allocated = allocation_df[allocation_df["recommended_officers"] > 0].copy()
total_allocated = allocated["recommended_officers"].sum()
zones_covered   = len(allocated)

# ---------------------------------------------------------------------------
# KPI strip
# ---------------------------------------------------------------------------
st.markdown('<div class="section-header">ALLOCATION SUMMARY</div>', unsafe_allow_html=True)

k1, k2, k3, k4, k5 = st.columns(5)
with k1:
    st.metric("Officers Available", f"{total_officers}")
with k2:
    st.metric("Officers Deployed", f"{total_allocated}")
with k3:
    st.metric("Zones Covered", f"{zones_covered}")
with k4:
    crit_zones = len(allocated[allocated["priority_band"] == "Critical"])
    st.metric("🔴 Critical Zones", f"{crit_zones}")
with k5:
    avg_weight = allocated["allocation_weight"].mean()
    st.metric("Avg Allocation Score", f"{avg_weight:.3f}")

st.markdown("<br>", unsafe_allow_html=True)

# ---------------------------------------------------------------------------
# Download CSV
# ---------------------------------------------------------------------------
dl_cols = [
    "priority_rank", "hotspot_name", "police_station", "priority_band",
    "recommended_officers", "allocation_pct", "allocation_weight",
    "impact_score", "pcis_score", "drift_score", "priority_score",
]
available_dl = [c for c in dl_cols if c in allocated.columns]
csv_bytes = allocated[available_dl].to_csv(index=False).encode("utf-8")

col_spacer, col_dl = st.columns([8, 2])
with col_dl:
    st.download_button(
        label="📥 Download Allocation CSV",
        data=csv_bytes,
        file_name="officer_allocation.csv",
        mime="text/csv",
        use_container_width=True,
    )

# ---------------------------------------------------------------------------
# Visualisations — Row 1
# ---------------------------------------------------------------------------
v1, v2 = st.columns([1, 1], gap="large")

with v1:
    st.markdown('<div class="section-header">TOP RECOMMENDED ENFORCEMENT ZONES</div>',
                unsafe_allow_html=True)
    top_zones = allocated.head(top_n_display)
    fig_bar = go.Figure(go.Bar(
        x=top_zones["recommended_officers"],
        y=top_zones["hotspot_name"].str[:35],
        orientation="h",
        marker=dict(
            color=top_zones["allocation_weight"],
            colorscale=[[0, "#1f6feb"], [0.5, "#ffa94d"], [1, "#ff6b6b"]],
            line=dict(color="rgba(255,107,107,0.3)", width=1),
        ),
        text=[f"  {o}" for o in top_zones["recommended_officers"]],
        textposition="inside",
        textfont=dict(size=11, color="#f0f6fc"),
        hovertemplate=(
            "<b>%{y}</b><br>"
            "Officers: %{x}<br>"
            "Weight: %{marker.color:.3f}<extra></extra>"
        ),
    ))
    fig_bar.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(13,17,23,0.6)",
        font=dict(family="Inter", color="#8b949e"),
        xaxis=dict(title="Officers Allocated", gridcolor="#21262d"),
        yaxis=dict(autorange="reversed", tickfont=dict(size=10, color="#e6edf3")),
        height=max(300, min(len(top_zones) * 28, 600)),
        margin=dict(l=0, r=10, t=10, b=40),
        hoverlabel=dict(bgcolor="#161b22", bordercolor="#30363d"),
    )
    st.plotly_chart(fig_bar, use_container_width=True, config={"displayModeBar": False})

with v2:
    st.markdown('<div class="section-header">ALLOCATION BY PRIORITY BAND</div>',
                unsafe_allow_html=True)

    band_agg = (
        allocated.groupby("priority_band")["recommended_officers"]
        .sum()
        .reindex(["Critical", "High", "Medium", "Low"])
        .fillna(0)
        .astype(int)
    )
    band_colors = ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c"]

    fig_donut = go.Figure(go.Pie(
        labels=band_agg.index.tolist(),
        values=band_agg.values.tolist(),
        hole=0.58,
        marker=dict(colors=band_colors, line=dict(color="#0d1117", width=2)),
        textinfo="label+percent",
        textfont=dict(size=12, color="#f0f6fc"),
        hovertemplate="<b>%{label}</b><br>%{value} officers<br>%{percent}<extra></extra>",
    ))
    fig_donut.add_annotation(
        text=f"<b>{total_allocated}</b><br><span style='font-size:10px'>officers</span>",
        x=0.5, y=0.5,
        font=dict(size=16, color="#f0f6fc", family="Inter"),
        showarrow=False,
        align="center",
    )
    fig_donut.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(0,0,0,0)",
        font=dict(family="Inter", color="#8b949e"),
        showlegend=True,
        legend=dict(orientation="v", x=1.0, y=0.5,
                    font=dict(size=12, color="#e6edf3"),
                    bgcolor="rgba(0,0,0,0)"),
        height=340,
        margin=dict(l=0, r=10, t=10, b=10),
        hoverlabel=dict(bgcolor="#161b22", bordercolor="#30363d"),
    )
    st.plotly_chart(fig_donut, use_container_width=True, config={"displayModeBar": False})

# ---------------------------------------------------------------------------
# Visualisations — Row 2
# ---------------------------------------------------------------------------
st.markdown("<br>", unsafe_allow_html=True)
r1, r2 = st.columns([1, 1], gap="large")

with r1:
    st.markdown('<div class="section-header">ALLOCATION WEIGHT DISTRIBUTION</div>',
                unsafe_allow_html=True)
    fig_hist = px.histogram(
        allocated,
        x="allocation_weight",
        nbins=25,
        color="priority_band",
        color_discrete_map={
            "Critical": "#ff6b6b", "High": "#ffa94d",
            "Medium": "#ffd43b", "Low": "#69db7c",
        },
    )
    fig_hist.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(13,17,23,0.6)",
        font=dict(color="#8b949e"),
        xaxis=dict(title="Allocation Weight", gridcolor="#21262d"),
        yaxis=dict(title="Number of Hotspots", gridcolor="#21262d"),
        margin=dict(l=0, r=0, t=10, b=0),
        barmode="stack",
        height=280,
    )
    st.plotly_chart(fig_hist, use_container_width=True)

with r2:
    st.markdown('<div class="section-header">WEIGHT COMPONENTS BREAKDOWN</div>',
                unsafe_allow_html=True)

    weights = {
        "Priority Score (0.35)": 0.35,
        "PCIS Score (0.25)": 0.25,
        "Drift Score (0.20)": 0.20,
        "Repeat Offenders (0.15)": 0.15,
        "Violation Density (0.05)": 0.05,
    }
    fig_weights = go.Figure(go.Bar(
        x=list(weights.values()),
        y=list(weights.keys()),
        orientation="h",
        marker=dict(color=["#58a6ff", "#79c0ff", "#ffa94d", "#da77f2", "#69db7c"]),
        text=[f"  {v:.0%}" for v in weights.values()],
        textposition="inside",
        textfont=dict(size=12, color="#f0f6fc"),
    ))
    fig_weights.update_layout(
        paper_bgcolor="rgba(0,0,0,0)",
        plot_bgcolor="rgba(13,17,23,0.6)",
        font=dict(color="#8b949e"),
        xaxis=dict(title="Weight", gridcolor="#21262d", tickformat=".0%"),
        yaxis=dict(autorange="reversed"),
        margin=dict(l=0, r=0, t=10, b=0),
        height=280,
    )
    st.plotly_chart(fig_weights, use_container_width=True)

# ---------------------------------------------------------------------------
# Officer Allocation Table
# ---------------------------------------------------------------------------
st.markdown("<br>", unsafe_allow_html=True)
st.markdown('<div class="section-header">OFFICER ALLOCATION TABLE</div>',
            unsafe_allow_html=True)

table_cols = [
    "priority_rank", "hotspot_name", "police_station", "priority_band",
    "recommended_officers", "allocation_pct", "impact_score",
    "priority_score", "pcis_score", "drift_score",
]
available_cols = [c for c in table_cols if c in allocated.columns]
table_display = allocated.head(top_n_display)[available_cols].copy()

if "allocation_pct" in table_display.columns:
    table_display["allocation_pct"] = table_display["allocation_pct"].round(2)
if "impact_score" in table_display.columns:
    table_display["impact_score"] = table_display["impact_score"].round(1)

st.dataframe(
    table_display,
    use_container_width=True,
    hide_index=True,
    column_config={
        "priority_rank":        st.column_config.NumberColumn("Rank", width="small"),
        "hotspot_name":         st.column_config.TextColumn("Hotspot", width="large"),
        "police_station":       st.column_config.TextColumn("Station", width="medium"),
        "priority_band":        st.column_config.TextColumn("Band", width="small"),
        "recommended_officers": st.column_config.NumberColumn("Officers", format="%d"),
        "allocation_pct":       st.column_config.NumberColumn("Alloc %", format="%.2f"),
        "impact_score":         st.column_config.NumberColumn("Impact", format="%.1f"),
        "priority_score":       st.column_config.NumberColumn("Priority", format="%.2f"),
        "pcis_score":           st.column_config.NumberColumn("PCIS", format="%.2f"),
        "drift_score":          st.column_config.NumberColumn("Drift", format="%.1f"),
    },
)

# ---------------------------------------------------------------------------
# Full table expander
# ---------------------------------------------------------------------------
st.markdown("<br>", unsafe_allow_html=True)
with st.expander("📊 Full Allocation Table (All Assigned Hotspots)"):
    st.dataframe(
        allocated[available_cols],
        use_container_width=True,
        hide_index=True,
        column_config={
            "priority_rank":        st.column_config.NumberColumn("Rank", width="small"),
            "hotspot_name":         st.column_config.TextColumn("Hotspot", width="large"),
            "police_station":       st.column_config.TextColumn("Station", width="medium"),
            "priority_band":        st.column_config.TextColumn("Band", width="small"),
            "recommended_officers": st.column_config.NumberColumn("Officers", format="%d"),
            "allocation_pct":       st.column_config.NumberColumn("Alloc %", format="%.2f"),
            "impact_score":         st.column_config.NumberColumn("Impact", format="%.1f"),
            "priority_score":       st.column_config.NumberColumn("Priority", format="%.2f"),
            "pcis_score":           st.column_config.NumberColumn("PCIS", format="%.2f"),
            "drift_score":          st.column_config.NumberColumn("Drift", format="%.1f"),
        },
    )
