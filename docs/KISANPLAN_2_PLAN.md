# KisanPlan 2.0 — Implementation Plan

## Phase 1 Audit Summary

### 1. Existing Components Reused
- `Screen`, `GlassCard`, `PrimaryButton`, `SecondaryButton`, `AppHeader` (`components/ui.tsx`)
- `WeatherCard`, `SoilMoistureCard`, `CropCheckCard`, `DataAvailabilityCard`, `MotorStatusCard`, `MotorActivityCard`, `MotorStatsCard`, `SevenDayPlanner`, `AlertCard`
- `BottomNavigation` (`Dashboard`, `Planner`, `Alerts`, `More`) + `LanguageSelectorPill`
- `FarmContext`, `PlanContext`, `LanguageContext`, `utils/storage.ts`, `utils/dataCache.ts`

### 2. Existing Components & Screens Improved
- `components/ui.tsx`: Add design tokens and shared UI building blocks (`SectionHeader`, `MetricCard`, `FeatureCard`, `InsightCard`, `EmptyState`, `LoadingState`, `ErrorState`).
- `screens/DashboardScreen.tsx`: Upgraded into a **Farm Command Center** with compact weather/soil/moisture/risk/profit/mandi/economics/schemes summaries and discoverable feature cards.
- `screens/AlertsScreen.tsx`: Merges live Predictive Crop Risk warnings and persisted alert history.
- `screens/ScanCropScreen.tsx`: Reads saved manual/lab N, P, K, pH, OC, EC values from Soil Intelligence instead of always passing defaults, and labels input provenance.
- `screens/MoreScreen.tsx`: Exposes navigation links for all 6 new modules alongside existing tools.

### 3. New Screens & Components
- **Components:** `components/ChartCard.tsx`, `components/ProfitSummaryCard.tsx`, `components/PriceComparisonCard.tsx`
- **Screens:**
  - `CropProfitScreen` — Feature 1: Crop Profitability & Side-by-Side Comparison
  - `MandiScreen` — Feature 2: Smart Mandi & Selling Intelligence
  - `CropRiskScreen` — Feature 3: Predictive Crop Risk & Early Warning Engine
  - `SchemesScreen` — Feature 4: Government Scheme & Crop Insurance Navigator
  - `SoilIntelligenceScreen` — Feature 5: Smart Soil & Nutrient Intelligence
  - `EconomicsScreen` — Feature 6: Complete Farm Economics Manager

### 4. Backend Changes (Additive Only)
- `server/sensor_bridge.py`: Add `GET /api/mandi` querying official data.gov.in Agmarknet API when configured (returns honest `available: false` when key/network is absent; never fabricates prices). Keep `/api/sensor`, `/api/predict`, `/api/fertilizer` untouched.

### 5. Data Models & Storage (`AsyncStorage`)
- `kisanplan:soil_profile` — manual/lab N, P, K, pH, OC, EC + source tags + updatedAt
- `kisanplan:economics_entries` — persisted expense & income transactions
- `kisanplan:mandi_quotes` & `kisanplan:mandi_cache` — farmer quotes + cached Agmarknet responses
- `kisanplan:risk_history` — timestamped weather/crop risk log
- `kisanplan:schemes_state` — eligibility answers + bookmarked schemes
- `kisanplan:profit_prefs` — land area, budget, water availability, preferred crops

### 6. Integrations & Risks
- Live Agmarknet requires `EXPO_PUBLIC_DATA_GOV_API_KEY` or server `DATA_GOV_API_KEY`; handled cleanly via unavailable state + cached/farmer-entered local mandi quotes.
- Groq (`EXPO_PUBLIC_GROK_API_KEY`) stays optional for explanatory notes only; deterministic agronomy/risk rules always run locally offline.
- ESP32 firmware (`farmer_iot/`) and ML weights (`weights/`) remain completely untouched.
