<div align="center">
  <img src="assets/icon.png" alt="KisanPlan Logo" width="96" height="96" />
  <h1>🌾 KisanPlan 2.0</h1>
  <p><strong>Intelligent Offline-First Farm Decision, ML &amp; IoT Assistant for Indian Farmers</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Expo-SDK%2058-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo SDK 58" />
    <img src="https://img.shields.io/badge/React%20Native-0.88-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React Native 0.88" />
    <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Python-3.9%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
    <img src="https://img.shields.io/badge/PyTorch-EfficientNet%20%2B%20MLP-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white" alt="PyTorch" />
    <img src="https://img.shields.io/badge/IoT-ESP32%20%2F%20COM5-E7352C?style=for-the-badge&logo=espressif&logoColor=white" alt="ESP32" />
    <img src="https://img.shields.io/badge/Languages-9%20Indian%20Languages-1E4D2B?style=for-the-badge" alt="9 Languages" />
    <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT License" />
  </p>

  <p>
    <a href="#-features">Features</a> •
    <a href="#-architecture">Architecture</a> •
    <a href="#-screens--navigation">Screens</a> •
    <a href="#-ml-models">ML Models</a> •
    <a href="#-installation--run">Installation &amp; Run</a> •
    <a href="#-api-endpoints">API Reference</a> •
    <a href="#-esp32-hardware-setup">Hardware</a> •
    <a href="#-validation--checks">Validation</a>
  </p>
</div>

---

**KisanPlan 2.0** unifies live weather, IoT soil-moisture telemetry, on-server PyTorch crop-disease and fertilizer models, crop profitability & weather-risk engines, official Agmarknet mandi intelligence, government scheme eligibility guidance, and farm economics into a single offline-resilient mobile and web Command Center.

---

## ✨ Features

### 🌱 Core Farm Telemetry & Diagnostics
| Icon | Feature | Description |
|:---:|---|---|
| 🌦️ | **7-Day Farm Planner & Water Engine** | Weather-aware irrigation & spray suitability (`Open-Meteo`), liters/acre calculation (`waterLogic.ts`), Sustainability Score, and interactive **What-If Simulator** |
| 💧 | **IoT Soil Moisture & Anomaly Check** | ESP32 + soil sensor telemetry over Wi-Fi / `COM5` serial with zero-latency local pump failsafe and sensor anomaly detection (`anomalyLogic.ts`) |
| 🔬 | **Crop Disease Scan** | PyTorch EfficientNet-B0 (`101` classes, 5-view TTA) + YOLO fallbacks with symptoms, prevention, and treatment knowledge base |
| 🗺️ | **Field Map & Auto Language** | Interactive OpenStreetMap WebView with GPS field selection and automatic localization across **9 Indian languages** |
| 🤖 | **Multilingual Farm Assistant** | Optional Groq LLM Q&A & weekly field note grounded in live farm context, with offline rule-based fallback |

### 🚀 KisanPlan 2.0 Intelligence Modules
| Icon | Module | Description |
|:---:|---|---|
| 📈 | **AI Crop Profitability & Selection** | Side-by-side crop comparison by season, land area, budget, water availability, and soil/weather fit (assumptions clearly labeled as estimates) |
| 🏪 | **Smart Mandi & Selling Intelligence** | Live Agmarknet (`data.gov.in`) market discovery + farmer-entered mandi quotes with transport cost deduction and net realization |
| ⚠️ | **Predictive Crop Risk & Early Warning** | Multi-day alerts for Heavy Rainfall, Waterlogging, Heat Stress, Drought, Disease-Favorable Weather, and Unsuitable Spraying |
| 🏛️ | **Govt Scheme & Insurance Navigator** | Searchable catalog (PM-KISAN, PMFBY, PMKSY, Soil Health Card, KCC, Maharashtra schemes) with preliminary eligibility checklist & official links |
| 🧪 | **Smart Soil & Nutrient Intelligence** | Lab / farmer-entered N, P, K, pH, Organic Carbon, EC overrides + SoilGrids API texture/drainage + `FertilizerMLP` with explicit source badges |
| 💰 | **Complete Farm Economics Manager** | Income & expense logging by crop and season, cost/revenue per acre, category breakdown, and break-even selling price |

---

## 🏗️ Architecture

![KisanPlan 2.0 technology stack workflow](assets/tech-stack-workflow.svg)

See [architecture-diagram.md](.github/modernize/assessment/engines/facts/architecture-diagram.md) for Mermaid diagrams and [docs/KISANPLAN_2_PLAN.md](docs/KISANPLAN_2_PLAN.md) for the KisanPlan 2.0 module plan.

```text
Expo Client (React Native 0.88 / Web / TypeScript — 17 Screens, 9 Languages, AsyncStorage Cache)
  │
  ├── Open-Meteo API          (7-day weather forecast + location geocoding)
  ├── BigDataCloud API        (reverse geocoding for state & auto language)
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
                                  └── Optional ESP32 on COM5 / Wi-Fi HTTP POST
```

---

## 📱 Screens & Navigation

KisanPlan 2.0 includes **17 connected screens** styled with shared design tokens (`theme/colors.ts`, `theme/tokens.ts`) and `@expo/vector-icons`:

| Group | Screens |
|---|---|
| **Main Tabs** | `Dashboard` (Farm Command Center) · `Planner` (7-Day Schedule) · `Alerts` (Risks & Anomalies) · `More` (Module Hub & Settings) |
| **Diagnostics & Field** | `ScanCrop` · `FieldMap` · `FarmSetup` · `WhatIf` · `Assistant` |
| **KisanPlan 2.0 Modules** | `CropProfit` · `Mandi` · `CropRisk` · `Schemes` · `SoilIntelligence` · `Economics` |
| **Onboarding** | `Welcome` · `Login` |

---

## 📂 Project Structure

```text
E:\Asymptote_PS09\
├── App.tsx                           ← Navigation stack & state providers
├── screens\                          ← 17 screens across tabs, tools & KisanPlan 2.0 modules
├── components\                       ← Reusable UI cards, charts, bottom dock & design system
├── context\                          ← FarmContext, PlanContext, LanguageContext, FarmIntelligenceContext
├── logic\                            ← Deterministic agronomy, risk, profit, anomaly, water & economics engines
├── services\                         ← Open-Meteo, SoilGrids, Mandi, Sensor, Predict, Fertilizer & Groq clients
├── data\                             ← Government schemes & insurance catalog (schemesData.ts)
├── i18n\translations.ts              ← 9 Indian languages + location-based auto detection
├── theme\                            ← Color palette & shared design tokens
├── server\
│   ├── sensor_bridge.py              ← Multi-threaded Python HTTP API (:5001) + COM5 ESP32 bridge
│   ├── predict_crop.py               ← EfficientNet-B0 (5-view TTA) + YOLO inference
│   ├── predict_fertilizer.py         ← FertilizerMLP inference
│   ├── disease_info.json             ← Curated symptoms, prevention, treatment knowledge base
│   ├── crop_disease_classes.json     ← 101 crop-disease class labels
│   ├── fertilizer_classes.json       ← 7 fertilizer classes
│   ├── fertilizer_model_metadata.json
│   └── requirements.txt
├── farmer_iot\                       ← ESP32 PlatformIO firmware (GPIO 34 sensor, GPIO 26 pump relay)
├── weights\                          ← PyTorch & YOLO model checkpoints
├── sample_images\                    ← Local test dataset (504 images, gitignored)
└── .env                              ← Local API keys & LAN URLs (gitignored)
```

---

## 🧠 ML Models

### 1. Crop Disease Classifier — EfficientNet-B0

| Property | Value |
|---|---|
| **Architecture** | EfficientNet-B0 (`torchvision`) with 5-view Test-Time Augmentation |
| **Classes** | `101` crop-disease combinations (`server/crop_disease_classes.json`) |
| **Input Size** | `224 × 224` RGB |
| **Primary Weights** | `weights/crop_disease_model_v2.pt` → `weights/crop_disease_model.pt` |
| **Fallbacks** | `weights/disease.pt` → `weights/best.pt` (Ultralytics YOLO) |

Supported scan crops include Apple, Banana, Bellpepper, Carrot, Cassava, Cherry, Chili, Coffee, Corn (Maize), Cucumber, Guava, Jamun, Jujube, Lemon, Mango, Orange, Peach, Pomegranate, Potato, Rice, Soybean, Strawberry, Sugarcane, Tea, Tomato, and Wheat. Crops outside the 101-class dataset (such as Cotton) are flagged rather than force-classified.

### 2. Fertilizer Recommender — FertilizerMLP

| Property | Value |
|---|---|
| **Architecture** | MLP: `19 → 256 → 256 → 128 → 64 → 7` (BatchNorm + Dropout) |
| **Classes** | `Compost`, `DAP`, `MOP`, `NPK`, `SSP`, `Urea`, `Zinc Sulphate` |
| **Input Features** | `19` soil, weather & crop context inputs (`StandardScaler` + `OrdinalEncoder` bundled inside `.pt`) |
| **Dataset & Metrics** | `10,000` rows (`7000 / 1500 / 1500` split) · `85.67%` val / `82.67%` test accuracy |
| **Weight File** | `weights/fertilizer_recommendation_model.pt` |

**Feature Sources & Transparency:**

| Feature Group | Source |
|---|---|
| `Crop_Type`, `Crop_Growth_Stage`, `Season` | Disease scan / Farm Setup profile / calendar month |
| `Temperature`, `Humidity`, `Rainfall` | Live `Open-Meteo` weather API |
| `Soil_Moisture` | Live ESP32 IoT sensor (or fallback when offline) |
| `Soil_Type` | `ISRIC SoilGrids` texture (or fallback) |
| `N`, `P`, `K`, `Soil_pH`, `Organic_Carbon`, `EC` | **Lab report / Farmer-entered** on Soil Intelligence screen; clearly tagged `Model default` only when omitted |

---

## ⚙️ Prerequisites

- **Client:** Node.js `18+` and `npm`
- **Python Server:** Python `3.9+` (tested with `C:\Users\HP\miniconda\python.exe`), `torch`, `torchvision`, `pillow`, `pyserial`, `numpy` (`ultralytics` optional for YOLO fallback)
- **Optional Hardware:** ESP32 dev board on `COM5` (`115200` baud) or Wi-Fi

---

## 🚀 Installation & Run

### 1. Install Dependencies

```powershell
cd E:\Asymptote_PS09
npm install
C:\Users\HP\miniconda\python.exe -m pip install -r server\requirements.txt
```

### 2. Configure `.env` *(Optional / Physical Phone & Live Keys)*

Create `E:\Asymptote_PS09\.env` (never commit `.env`):

```env
EXPO_PUBLIC_MODEL_URL=http://<YOUR_PC_LAN_IP>:5001
EXPO_PUBLIC_IOT_SENSOR_URL=http://<YOUR_PC_LAN_IP>:5001
DATA_GOV_API_KEY=<OPTIONAL_DATA_GOV_IN_AGMARKNET_KEY>
EXPO_PUBLIC_GROK_API_KEY=<OPTIONAL_GROQ_API_KEY>
```

> **Web Browser** on the same PC automatically resolves `http://localhost:5001` without needing `EXPO_PUBLIC_MODEL_URL`.

### 3. Start Python ML & Sensor Bridge *(Terminal 1)*

```powershell
cd E:\Asymptote_PS09\server
C:\Users\HP\miniconda\python.exe sensor_bridge.py
```

```text
[OK] Loaded PyTorch EfficientNet-B0 model ... (101 classes)
[OK] Loaded FertilizerMLP ... (7 classes, 19 features)
sensor api     http://0.0.0.0:5001/api/sensor
predict api    http://0.0.0.0:5001/api/predict
fertilizer api http://0.0.0.0:5001/api/fertilizer
mandi api      http://0.0.0.0:5001/api/mandi
```

> `serial wait COM5: could not open port` is normal when no ESP32 is connected via USB; all software features and ML/mandi APIs continue running normally.

### 4. Start Expo Client *(Terminal 2)*

```powershell
cd E:\Asymptote_PS09
npx expo start --clear
```

Press **`w`** for Web, **`a`** for Android emulator, or scan the QR code in **Expo Go**.

---

## 🔌 API Endpoints

All endpoints are served by `server/sensor_bridge.py` on port `5001` with CORS enabled.

| Method & Path | Purpose |
|---|---|
| `GET /api/sensor` | Returns live ESP32 soil moisture, status (`live`/`offline`), pump state, statistics, and 30-min activity history |
| `POST /api/sensor` | Accepts `{ "soilMoisture": 42 }` to update moisture state |
| `POST /api/predict` | Accepts `{ "imageBase64": "<base64>" }`, returns crop, disease, confidence, treatment, prevention & top-k |
| `POST /api/fertilizer` | Accepts `{ "features": { ...19 features... } }`, returns recommended fertilizer, confidence & top-k |
| `GET /api/mandi` | Accepts `?crop=&state=&district=`, queries `api.data.gov.in` Agmarknet records with 15-min cache |

<details>
<summary><strong>📄 Sample API Request &amp; Response Shapes</strong></summary>

#### `GET /api/sensor`
```json
{
  "soilMoisture": 44,
  "moisture": 44,
  "status": "live",
  "pump": "STANDBY",
  "motorMonitor": {
    "motor": "OFF",
    "reason": "The ESP32 reports standby, so the pump is off. Soil moisture is 44%.",
    "statistics": { "status": "OFF", "totalOnSeconds": 18.0, "onCount": 2 }
  }
}
```

#### `POST /api/predict`
```json
{
  "crop": "Tomato",
  "disease": "Late Blight",
  "detected": true,
  "confidence": 0.964,
  "confidence_pct": "96.4%",
  "confidence_level": "HIGH",
  "treatment": "...",
  "prevention": "..."
}
```

#### `POST /api/fertilizer`
```json
{
  "recommended_fertilizer": "NPK",
  "confidence": 0.842,
  "confidence_pct": "84.2%",
  "confidence_level": "HIGH",
  "top_k": [
    { "rank": 1, "fertilizer": "NPK", "confidence": 0.842, "confidence_pct": "84.2%" }
  ]
}
```

#### `GET /api/mandi?crop=Wheat&state=Maharashtra`
```json
{
  "available": true,
  "source": "Agmarknet (data.gov.in)",
  "records": [
    {
      "market": "Pune APMC",
      "district": "Pune",
      "state": "Maharashtra",
      "commodity": "Wheat",
      "minPrice": 2250,
      "maxPrice": 2580,
      "modalPrice": 2420
    }
  ]
}
```

</details>

---

## 🛠️ ESP32 Hardware Setup

Firmware in [farmer_iot/src/main.cpp](farmer_iot/src/main.cpp) executes local pump logic **before** attempting Wi-Fi telemetry (`DRY_VALUE = 4095`, `WET_VALUE = 1500`):

| Pin / Threshold | Assignment / Behavior |
|---|---|
| `GPIO 34` | Capacitive / analog soil moisture input |
| `GPIO 26` | Pump relay (`HIGH` when moisture `< 30%`, `LOW` otherwise) |
| `GPIO 27` | Blue LED — `STANDBY` (`30% – 70%`) |
| `GPIO 25` | Red LED — `OFF` (`> 70%`) |

Update `ssid`, `password`, and `serverName` (`http://<YOUR_PC_IP>:5001/api/sensor`) in `farmer_iot/src/main.cpp` before flashing with PlatformIO.

---

## 🌐 Language Support

Auto-detects regional language from Farm Setup coordinates/location, with manual switching via the header 🌐 pill:

| State / Region | Language |
|---|---|
| Maharashtra, Goa | Marathi (`मराठी`) |
| Punjab, Chandigarh | Punjabi (`ਪੰਜਾਬੀ`) |
| Gujarat | Gujarati (`ગુજરાતી`) |
| Tamil Nadu, Puducherry | Tamil (`தமிழ்`) |
| Karnataka | Kannada (`ಕನ್ನಡ`) |
| Telangana, Andhra Pradesh | Telugu (`తెలుగు`) |
| West Bengal, Tripura | Bengali (`বাংলা`) |
| UP, MP, Rajasthan, Bihar, Haryana, Delhi, etc. | Hindi (`हिंदी`) |
| Others | English (`English`) |

---

## ✅ Validation & Checks

```powershell
cd E:\Asymptote_PS09

# TypeScript type check
npx tsc --noEmit

# Expo SDK & config check
npx expo-doctor

# Fertilizer model smoke test
C:\Users\HP\miniconda\python.exe server\predict_fertilizer.py

# Verify running Python API
Invoke-WebRequest http://127.0.0.1:5001/api/sensor -UseBasicParsing
```

---

## 📌 Honest Limitations

- **Live Mandi Feed:** Requires a valid `DATA_GOV_API_KEY` and internet connectivity; when unavailable, the app displays cached or farmer-entered quotes without inventing prices.
- **Disease Classification Scope:** Covers the `101` trained classes in `server/crop_disease_classes.json` (excluding unsupported crops such as Cotton) and recommends agronomist confirmation rather than acting as a lab diagnosis.
- **Estimates vs. Measurements:** Crop profitability, yield ranges, break-even projections, and water savings are clearly labeled estimates based on agronomic benchmarks and farmer inputs.
- **Hardware Safety Boundary:** Pump relay actuation is controlled exclusively by local ESP32 firmware thresholds (`farmer_iot/src/main.cpp`), never remotely from the mobile client.

---

## 📄 License

Released under the [MIT License](LICENSE).
