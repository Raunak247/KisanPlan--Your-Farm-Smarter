# KisanPlan 2.0

**KisanPlan 2.0** is an offline-capable, multilingual Expo / React Native & Web farm decision platform for Indian farmers. It unifies live weather, IoT soil-moisture telemetry, PyTorch crop-disease and fertilizer ML models, crop profitability & risk intelligence, live Agmarknet mandi comparison, government scheme navigation, and farm economics into one Command Center.

---

## Features

### Core Farm Telemetry & Diagnostics
| Feature | Description |
|---------|-------------|
| 🌦️ **7-Day Farm Planner & Water Engine** | Weather-aware irrigation & spray suitability (`Open-Meteo`), liters/acre optimization, What-If simulator, and Sustainability Score |
| 💧 **IoT Soil Moisture & Anomaly Check** | ESP32 + capacitive sensor over Wi-Fi / `COM5` serial with zero-latency local pump failsafe and anomaly detection |
| 🔬 **Crop Disease Scan** | PyTorch EfficientNet-B0 (101 classes, 5-view TTA) with YOLO fallback, symptoms, prevention, and treatment guidance |
| 🗺️ **Field Map & Auto Language** | Interactive OpenStreetMap WebView with GPS field selection and automatic localization across 9 Indian languages |
| 🤖 **Multilingual Farm Assistant** | Optional Groq LLM Q&A & week summary grounded in farm context, with offline rule-based fallback |

### KisanPlan 2.0 Intelligence Modules
| Module | Description |
|--------|-------------|
| 📈 **AI Crop Profitability & Selection** | Side-by-side crop comparison by season, land area, budget, water availability, and soil/weather fit (clearly labeled estimates) |
| 🏪 **Smart Mandi & Selling Intelligence** | Live Agmarknet (`data.gov.in`) market discovery + farmer-entered mandi quotes with transport cost deduction and net return comparison |
| ⚠️ **Predictive Crop Risk & Early Warning** | Multi-day alerts for Heavy Rainfall, Waterlogging, Heat Stress, Drought, Disease-Favorable Weather, and Unsuitable Spraying |
| 🏛️ **Govt Scheme & Insurance Navigator** | Searchable catalog (PM-KISAN, PMFBY, PMKSY, Soil Health Card, KCC, Maharashtra schemes) with preliminary eligibility checklist & official links |
| 🧪 **Smart Soil & Nutrient Intelligence** | Manual/lab N, P, K, pH, Organic Carbon, EC entry overriding defaults + SoilGrids API texture/drainage + `FertilizerMLP` with clear source tags |
| 💰 **Complete Farm Economics Manager** | Income & expense logging by crop and season, cost/revenue per acre, and break-even selling price |

---

## Architecture

![KisanPlan technology stack workflow](assets/tech-stack-workflow.svg)

See [architecture-diagram.md](.github/modernize/assessment/engines/facts/architecture-diagram.md) for Mermaid diagrams and technology inventory, and [docs/KISANPLAN_2_PLAN.md](docs/KISANPLAN_2_PLAN.md) for the KisanPlan 2.0 module breakdown.

```text
Expo Client (React Native / Web / TypeScript — 17 Screens, 9 Languages, AsyncStorage Cache)
  │
  ├── Open-Meteo API          (7-day weather forecast + location geocoding)
  ├── BigDataCloud API        (reverse geocoding for state/language detection)
  ├── ISRIC SoilGrids API     (soil clay/sand/silt, texture, drainage, field capacity)
  ├── Optional Groq API       (multilingual assistant & advisor summary, offline rule fallback)
  │
  ├── POST /api/predict ──────► Python sensor_bridge.py (:5001)
  │                               ├── weights/crop_disease_model_v2.pt (EfficientNet-B0 primary)
  │                               ├── weights/crop_disease_model.pt    (EfficientNet-B0 backup)
  │                               └── weights/disease.pt & best.pt     (YOLO fallbacks)
  │
  ├── POST /api/fertilizer ───► Python sensor_bridge.py (:5001)
  │                               └── weights/fertilizer_recommendation_model.pt (FertilizerMLP)
  │
  ├── GET  /api/mandi ────────► Python sensor_bridge.py (:5001)
  │                               └── Official Agmarknet feed (data.gov.in, 15-min TTL cache)
  │
  └── GET/POST /api/sensor ───► Python sensor_bridge.py (:5001)
                                  └── Optional ESP32 on COM5 / Wi-Fi POST
```

---

## Project Structure

```text
E:\Asymptote_PS09\
├── App.tsx                           ← Navigation stack & providers
├── screens\                          ← 17 screens (Dashboard, Planner, ScanCrop, Mandi, CropProfit,
│                                        CropRisk, Schemes, SoilIntelligence, Economics, WhatIf, Assistant, ...)
├── components\                       ← Reusable UI cards, charts, navigation, tokens
├── context\                          ← FarmContext, PlanContext, LanguageContext, FarmIntelligenceContext
├── logic\                            ← Deterministic engines (irrigation, spraying, planner, anomaly, water,
│                                        sustainability, whatIf, cropProfit, cropRisk, schemes, soilIntelligence, economics)
├── services\                         ← API clients (predict, fertilizer, sensor, weather, soil, mandi, grok, assistant, location)
├── data\                             ← Govt schemes catalog (schemesData.ts)
├── i18n\translations.ts              ← 9 Indian languages + auto-detection by state
├── theme\                            ← Color palette & design tokens
├── server\
│   ├── sensor_bridge.py              ← Multi-threaded Python HTTP API (:5001) + COM5 ESP32 bridge
│   ├── predict_crop.py               ← EfficientNet-B0 (5-view TTA) + YOLO inference
│   ├── predict_fertilizer.py         ← FertilizerMLP inference
│   ├── disease_info.json             ← Curated symptoms, prevention, treatment KB
│   ├── crop_disease_classes.json     ← 101 crop-disease class labels
│   ├── fertilizer_classes.json       ← 7 fertilizer labels
│   ├── fertilizer_model_metadata.json
│   └── requirements.txt
├── farmer_iot\                       ← ESP32 PlatformIO firmware (GPIO 34 sensor, GPIO 26 pump relay)
├── weights\                          ← PyTorch & YOLO model checkpoints
├── sample_images\                    ← Local test dataset (504 images, 5 per class, gitignored)
└── .env                              ← Local API keys & LAN URLs (gitignored)
```

---

## ML Models

### 1. Crop Disease Model — EfficientNet-B0

| Property | Value |
|----------|-------|
| Architecture | EfficientNet-B0 (`torchvision`) with 5-view Test-Time Augmentation |
| Classes | 101 crop-disease combinations |
| Image size | 224 × 224 |
| Weight files | `weights/crop_disease_model_v2.pt` (primary) → `weights/crop_disease_model.pt` |
| Fallbacks | `weights/disease.pt` → `weights/best.pt` (Ultralytics YOLO) |

Supported scan crops include Apple, Banana, Bellpepper, Carrot, Cassava, Cherry, Chili, Coffee, Corn (Maize), Cucumber, Guava, Jamun, Jujube, Lemon, Mango, Orange, Peach, Pomegranate, Potato, Rice, Soybean, Strawberry, Sugarcane, Tea, Tomato, and Wheat. Crops outside the trained classes (such as Cotton) are not classified as supported leaf scan results.

### 2. Fertilizer Recommendation Model — FertilizerMLP

| Property | Value |
|----------|-------|
| Architecture | MLP: `19 → 256 → 256 → 128 → 64 → 7` (BatchNorm + Dropout) |
| Classes | Compost, DAP, MOP, NPK, SSP, Urea, Zinc Sulphate |
| Input features | 19 (soil + weather + crop context) |
| Trained dataset | 10,000 rows (`7000 / 1500 / 1500` split) |
| Metrics | 85.67% best validation accuracy / 82.67% test accuracy |
| Weight file | `weights/fertilizer_recommendation_model.pt` |

**Input Sources & Provenance:**

| Feature Group | Source |
|---------------|--------|
| `Crop_Type`, `Crop_Growth_Stage`, `Season` | Scan result / Farm profile / calendar month |
| `Temperature`, `Humidity`, `Rainfall` | Live Open-Meteo weather API |
| `Soil_Moisture` | Live ESP32 IoT sensor (or fallback when offline) |
| `Soil_Type` | ISRIC SoilGrids API texture (or fallback) |
| `N`, `P`, `K`, `Soil_pH`, `Organic_Carbon`, `EC` | **Lab report / Farmer-entered** via Soil Intelligence screen; clearly tagged as `Model default` only when left blank |

---

## Prerequisites

### Expo Client
- Node.js 18+
- `npm`

### Python Server
- Python 3.9+ (tested with `C:\Users\HP\miniconda\python.exe`)
- `torch`, `torchvision`, `pillow`, `pyserial`, `numpy` (and `ultralytics` for YOLO fallback)

### Optional Hardware
- ESP32 dev board on **COM5** (115200 baud) or Wi-Fi
- Soil moisture sensor on **GPIO 34**, Pump relay on **GPIO 26**, LEDs on **GPIO 25 / 27**
- Hardware executes pump automation locally with zero internet dependency (`<30%` ON, `30–70%` STANDBY, `>70%` OFF).

---

## First-time Installation

```powershell
cd E:\Asymptote_PS09
npm install
C:\Users\HP\miniconda\python.exe -m pip install -r server\requirements.txt
```

### `.env` Configuration (Optional / Required for Physical Phone & Live APIs)

Create `E:\Asymptote_PS09\.env` (never commit `.env`):

```env
EXPO_PUBLIC_MODEL_URL=http://<YOUR_PC_LAN_IP>:5001
EXPO_PUBLIC_IOT_SENSOR_URL=http://<YOUR_PC_LAN_IP>:5001
DATA_GOV_API_KEY=<OPTIONAL_DATA_GOV_IN_AGMARKNET_KEY>
EXPO_PUBLIC_GROK_API_KEY=<OPTIONAL_GROQ_API_KEY>
```

> **Web browser** on the same PC automatically resolves `http://localhost:5001` without needing `EXPO_PUBLIC_MODEL_URL`.

---

## Run the Project

Open **two PowerShell terminals**:

### Terminal 1 — Python Server

```powershell
cd E:\Asymptote_PS09\server
C:\Users\HP\miniconda\python.exe sensor_bridge.py
```

Expected startup output:

```text
[OK] Loaded PyTorch EfficientNet-B0 model ... (101 classes)
[OK] Loaded FertilizerMLP ... (7 classes, 19 features)
sensor api     http://0.0.0.0:5001/api/sensor
predict api    http://0.0.0.0:5001/api/predict
fertilizer api http://0.0.0.0:5001/api/fertilizer
mandi api      http://0.0.0.0:5001/api/mandi
```

> `serial wait COM5: could not open port` is expected when no ESP32 is connected via USB; all software features and ML/mandi APIs continue working normally.

### Terminal 2 — Expo App

```powershell
cd E:\Asymptote_PS09
npx expo start --clear
```

Press **`w`** (Web), **`a`** (Android emulator), or scan the QR code with **Expo Go** on your phone.

---

## API Endpoints (`sensor_bridge.py` on port `5001`)

| Method & Path | Purpose |
|---------------|---------|
| `GET /api/sensor` | Returns live ESP32 moisture, status (`live` / `offline`), pump state, statistics, and 30-min history |
| `POST /api/sensor` | Accepts `{ "soilMoisture": 42 }` to post a moisture update |
| `POST /api/predict` | Accepts `{ "imageBase64": "<base64>" }`, returns `crop`, `disease`, `confidence`, `status`, `treatment`, `prevention`, `top_predictions` |
| `POST /api/fertilizer` | Accepts `{ "features": { ...19 features... } }`, returns `recommended_fertilizer`, `confidence`, `confidence_pct`, `confidence_level`, `top_k` |
| `GET /api/mandi` | Accepts `?crop=&state=&district=`, proxies official Agmarknet records from `api.data.gov.in` (returns `available: false` cleanly when key/network is absent; never fabricates prices) |

---

## Language Support

Auto-detects regional language from saved farm location in Farm Setup (manual switch via the header language pill):

| State / Region | Language |
|----------------|----------|
| Maharashtra, Goa | Marathi (`mr`) |
| Punjab, Chandigarh | Punjabi (`pa`) |
| Gujarat | Gujarati (`gu`) |
| Tamil Nadu, Puducherry | Tamil (`ta`) |
| Karnataka | Kannada (`kn`) |
| Telangana, Andhra Pradesh | Telugu (`te`) |
| West Bengal, Tripura | Bengali (`bn`) |
| UP, MP, Rajasthan, Bihar, Haryana, Delhi, etc. | Hindi (`hi`) |
| Others | English (`en`) |

---

## Validation & Checks

```powershell
cd E:\Asymptote_PS09

# TypeScript check
npx tsc --noEmit

# Expo project health check
npx expo-doctor

# Direct fertilizer model smoke test
C:\Users\HP\miniconda\python.exe server\predict_fertilizer.py

# Verify local Python API
Invoke-WebRequest http://127.0.0.1:5001/api/sensor -UseBasicParsing
```

---

## Honest Limitations

- **Mandi live prices** require a valid `DATA_GOV_API_KEY` and internet access; otherwise the app displays cached quotes or farmer-entered quotes without inventing prices.
- **Disease classification** covers the 101 trained classes in `crop_disease_classes.json` (excluding unsupported crops such as Cotton) and recommends agronomist confirmation rather than claiming medical/lab certainty.
- **Crop profitability & water savings** use agronomic reference benchmarks and farmer inputs and are labeled as estimates, not guaranteed yields or returns.
- **ESP32 hardware relay** executes moisture thresholds locally on-device (`farmer_iot/src/main.cpp`) and does not accept remote pump commands from the mobile app.
