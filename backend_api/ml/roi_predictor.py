"""
backend_api/ml/roi_predictor.py
================================
RandomForestRegressor-based ROI prediction engine.

Replaces the lookup-table interpolation with a trained ML model.
The model is trained at import time from the existing roi_simulation.csv
augmented with synthetic interpolation points so the Random Forest can
generalise across the full slider range (officers=1..50, intensity=0.5..1.5).

WHY SYNTHETIC TARGETS ARE NEEDED:
The real roi_simulation.csv contains only 8 hand-computed scenarios.
A RandomForestRegressor cannot meaningfully interpolate from 8 rows alone.
We generate ~500 synthetic rows by interpolating between the real scenarios
using the same physics-based formulas documented in the CSV assumption_notes.
The Random Forest then learns these relationships and can predict smoothly
for any slider combination.
"""

import os
import sys
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
import joblib
from pathlib import Path

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
_THIS_DIR     = Path(__file__).resolve().parent
_BACKEND_DIR  = _THIS_DIR.parent
_PROJECT_ROOT = _BACKEND_DIR.parent
_PROCESSED    = _PROJECT_ROOT / "data" / "processed"
_ROI_CSV      = _PROCESSED / "roi_simulation.csv"
_MODEL_PATH   = _THIS_DIR / "roi_model.joblib"


def _generate_training_data() -> pd.DataFrame:
    """
    Generate training data from the real ROI scenarios.

    The real CSV contains 8 scenarios with known assumption formulas:
        patrol_visits = officers * 20 * intensity
        effective_reduction_pct = min(patrol_visits * 0.5 * intensity, 70)
        projected_pcis_reduction = effective_reduction_pct * 0.4 * (hotspots_targeted / 50)
        hotspot_reduction_count = round(hotspots_targeted * effective_reduction_pct / 100)
        repeat_offender_reduction = round(hotspots_targeted * patrol_visits * 0.08 / 100)

    We use these formulas to generate dense training points across the
    full slider range so the RF can learn the underlying relationships.
    """
    real_df = pd.read_csv(_ROI_CSV)

    # Build a dense grid
    officers_range = np.arange(1, 51, 1)        # 1 to 50
    intensity_range = np.arange(0.5, 1.6, 0.1)  # 0.5 to 1.5

    rows = []
    for off in officers_range:
        for inten in intensity_range:
            # Scale hotspots_targeted proportionally (capped at 701)
            hotspots_targeted = min(int(round(off * 5)), 701)

            patrol_visits = int(round(off * 20 * inten))

            # Effective reduction percentage (capped at 70%)
            effective_reduction = min(patrol_visits * 0.5 * inten / 100.0, 70.0)
            effective_reduction = max(effective_reduction, 0.0)

            # PCIS reduction
            pcis_reduction = effective_reduction * 0.4 * (hotspots_targeted / 50.0)
            pcis_reduction = min(pcis_reduction, 25.0)  # cap same as frontend

            # Hotspot reduction count
            hotspot_reduction_count = int(round(
                hotspots_targeted * effective_reduction / 100.0
            ))

            # Repeat offender reduction
            ro_reduction = int(round(
                hotspots_targeted * patrol_visits * 0.08 / 100.0
            ))

            rows.append({
                "additional_officers": off,
                "enforcement_intensity": round(inten, 1),
                "hotspots_targeted": hotspots_targeted,
                "patrol_visits_added_per_month": patrol_visits,
                "effective_reduction_pct": round(effective_reduction, 2),
                "projected_pcis_reduction": round(pcis_reduction, 2),
                "projected_hotspot_reduction_count": hotspot_reduction_count,
                "estimated_repeat_offender_reduction": ro_reduction,
            })

    # Also include the real scenarios
    for _, row in real_df.iterrows():
        rows.append({
            "additional_officers": row["additional_officers"],
            "enforcement_intensity": row["enforcement_intensity"],
            "hotspots_targeted": row["hotspots_targeted"],
            "patrol_visits_added_per_month": row["patrol_visits_added_per_month"],
            "effective_reduction_pct": row["effective_reduction_pct"],
            "projected_pcis_reduction": row["projected_pcis_reduction"],
            "projected_hotspot_reduction_count": row["projected_hotspot_reduction_count"],
            "estimated_repeat_offender_reduction": row["estimated_repeat_offender_reduction"],
        })

    return pd.DataFrame(rows)


def _train_model():
    """Train and save a RandomForestRegressor model."""
    df = _generate_training_data()

    features = ["additional_officers", "enforcement_intensity"]
    targets = [
        "projected_pcis_reduction",
        "hotspots_targeted",
        "patrol_visits_added_per_month",
        "estimated_repeat_offender_reduction",
    ]

    X = df[features].values
    Y = df[targets].values

    model = RandomForestRegressor(
        n_estimators=100,
        max_depth=12,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X, Y)

    joblib.dump({"model": model, "features": features, "targets": targets}, _MODEL_PATH)
    return model, features, targets


def _load_model():
    """Load model from disk, or train if not present."""
    if _MODEL_PATH.exists():
        bundle = joblib.load(_MODEL_PATH)
        return bundle["model"], bundle["features"], bundle["targets"]
    return _train_model()


# ---------------------------------------------------------------------------
# Module-level model loading (happens once at FastAPI startup)
# ---------------------------------------------------------------------------
_model, _feature_names, _target_names = _load_model()


def predict_roi(officers: int, intensity: float) -> dict:
    """
    Predict ROI metrics for given slider values.

    Returns the SAME fields the frontend already expects so no UI changes
    are needed.
    """
    X = np.array([[officers, intensity]])
    preds = _model.predict(X)[0]

    pcis_reduction = max(0.0, min(float(preds[0]), 25.0))
    hotspots_targeted = max(1, min(int(round(preds[1])), 701))
    patrol_visits = max(0, int(round(preds[2])))
    ro_reduction = max(0, int(round(preds[3])))

    # Generate recommendation (same logic as current frontend)
    if officers < 15:
        recommendation = "Increase officer allocation to improve hotspot coverage."
    elif officers < 35:
        recommendation = "Balanced deployment. Focus on top-ranked emerging hotspots."
    else:
        recommendation = "Maximum enforcement coverage achieved. Prioritize repeat offender suppression."

    return {
        "projected_pcis_reduction": round(pcis_reduction, 2),
        "hotspots_targeted": hotspots_targeted,
        "patrol_visits_added_per_month": patrol_visits,
        "estimated_repeat_offender_reduction": ro_reduction,
        "recommendation": recommendation,
        "model": "RandomForestRegressor",
    }
