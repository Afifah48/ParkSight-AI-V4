# ParkSight AI

### Geospatial Parking Enforcement Intelligence Platform

ParkSight AI is an AI-powered analytics platform that analyzes historical parking
violation data to identify enforcement hotspots, detect emerging risk zones,
identify repeat offenders, and prioritize enforcement activity.

The platform transforms historical violation records into actionable spatial
and operational intelligence for more targeted parking enforcement.

---

## 🚀 Key Capabilities

- **Hotspot Detection** — Identify and rank high-concentration parking violation
  zones using geospatial clustering.
- **Emerging Hotspots** — Detect locations showing increasing violation activity
  over time.
- **Repeat Offender Analysis** — Identify vehicles with recurring violations.
- **Risk Prioritization** — Rank locations based on violation severity,
  frequency, and spatial concentration.
- **Interactive Risk Map** — Explore violation hotspots, clusters, and risk
  levels geographically.
- **Command Center** — Monitor enforcement KPIs and prioritize high-risk zones.
- **Enforcement Intelligence** — Convert historical violation patterns into
  prioritized intervention areas.

---

## 📊 Project Scale

| Metric | Result |
|---|---:|
| Parking violation records | **298K+** |
| Identified hotspots | **701** |
| Dashboard screens | **8** |
| Operational KPIs | **9** |
| Geospatial clustering | **DBSCAN** |

---

## 🏗️ System Architecture

```text
                    Historical Violation Data
                              │
                              ▼
                    ┌───────────────────┐
                    │ Data Processing   │
                    │ & Feature Engine  │
                    └─────────┬─────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │ Geospatial        │
                    │ Analytics         │
                    │                   │
                    │ DBSCAN            │
                    │ Spatial Aggregation│
                    │ Hotspot Analysis  │
                    └─────────┬─────────┘
                              │
                ┌─────────────┼─────────────┐
                ▼             ▼             ▼
           Hotspots      Risk Analysis   Offenders
                │             │             │
                └─────────────┼─────────────┘
                              ▼
                    ┌───────────────────┐
                    │ FastAPI Backend   │
                    │ REST APIs         │
                    └─────────┬─────────┘
                              │
                              ▼
                    ┌───────────────────┐
                    │ React / TypeScript│
                    │ Dashboard         │
                    └───────────────────┘
