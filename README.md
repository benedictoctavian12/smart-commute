# Smart Commute DSS (Decision Support System)

A hybrid spatial-routing, supervised machine learning, and probabilistic urban mobility Decision Support System (DSS). Smart Commute DSS combines real road and rail network topology (**OSRM** and **BRouter**), live and historical meteorological telemetry (**Open-Meteo**), a continuously updated **Random Forest Regressor**, and **Markov Chain / Hidden Markov Model (HMM)** risk analytics to evaluate multimodal travel time, late-arrival probability, $`\text{CO}_2`$ emissions, $`\text{PM}_{2.5}`$ exposure, and optimal departure windows.

---

## 1. System Architecture & Hybrid AI Overview

```mermaid
flowchart LR
    A["Spatial Graph & Geocoding<br/>(OSRM Driving/Foot, BRouter Rail/Shortest, Photon, Nominatim)"] --> C["Feature Engineering & Telemetry<br/>(10-Dim Feature Vector + Cold-Start Pipeline)"]
    B["Live & Historical Weather<br/>(Open-Meteo API + Diurnal Fallback)"] --> C
    C --> D["Supervised ML Predictor<br/>(RandomForestRegressor: 120 Trees, Max Depth 14)"]
    D --> E["ML-Adjusted Multimodal ETA<br/>(Car, Motorcycle, KRL/Rail Transit)"]
    D --> F["Probabilistic Risk Engine<br/>(3-State Markov Chain & Hidden Markov Model)"]
    E --> G["Multi-Criteria DSS Scorer<br/>(ETA, P(Late), CO2, PM2.5, Departure Window)"]
    F --> G
    G --> H["React 19 / Vite 8 / Leaflet Simulator<br/>(Interactive Map & Analytics Dashboard)"]
    E -.->|"log_route_observation()"| I["CSV Telemetry Store<br/>(traffic_dataset.csv)"]
    B -.->|"24h APScheduler Retrain"| I
    I -.->|"train_and_evaluate_model()"| D
```

### Core Stack
- **Backend (`backend/`)**: FastAPI (`0.159.1`), Uvicorn (`0.54.0`), HTTPX (`0.28.1`), Pydantic (`2.14.1`), python-dotenv (`1.2.4`), APScheduler (`3.11.3`), PyMySQL (`1.2.3`).
- **Machine Learning & Scientific Computing**: scikit-learn (`1.9.1`), pandas (`3.1.0`), NumPy (`2.5.4`), joblib (`1.6.0`).
- **Frontend (`frontend/`)**: React (`19.2.8`), Vite (`8.3.0`), Tailwind CSS (`4.3.3`), Leaflet (`1.9.4`) / React-Leaflet (`5.0.0`), Lucide React.
- **External Geospatial & Weather APIs**: OSRM (`router.project-osrm.org`), OSM.de Foot Routing, BRouter (`brouter.de/brouter`), Photon Komoot, OpenStreetMap Nominatim, Open-Meteo Forecast & Historical API.

---

## 2. Theoretical & Mathematical Foundations

Every equation and constant documented below reflects the exact implementation in the Python backend.

---

### A. Domain-Informed Synthetic Bootstrapping & Traffic Flow Theory
**Implementation:** [`backend/app/ml/data_pipeline.py`](backend/app/ml/data_pipeline.py)

#### Cold-Start Mitigation & Telemetry Loop
To avoid cold-start degradation when no historical GPS probe database is present, `generate_bootstrap_dataset(min_rows=1800)` fetches `past_days=21` of hourly meteorological telemetry from Open-Meteo (`fetch_open_meteo_historical_weather`)—with a deterministic tropical diurnal curve fallback (`_generate_fallback_weather_history`) if offline—and generates at least `MIN_BOOTSTRAP_ROWS = 1500` (default `1800`, capped at `MAX_DATASET_ROWS = 10000`) labeled observations across three recency strata:
- **Recent 24-hour window** (first `120` rows): age sampled uniformly over $`[0.1, 23.5]\text{ hours}`$.
- **7-day window** (next `360` rows): age sampled uniformly over $`[24.0, 167.5]\text{ hours}`$.
- **30-day baseline** (remaining rows): age sampled uniformly over $`[168.0, 708.0]\text{ hours}`$.

During normal operation, the dataset is continuously enriched by:
1. `log_route_observation(...)`: appends live route preview (`/api/preview`) and DSS analysis (`/api/analyze`) telemetry rows under `DATASET_LOCK`.
2. `refresh_daily_weather_data()`: pulls the latest 24 hourly Open-Meteo records every 24 hours and appends `48` new traffic-weather rows, keeping a rolling window of up to `10,000` records.

#### Feature Space & Road Type Encoding
The model operates on the 10-dimensional feature vector $`\mathbf{x} \in \mathbb{R}^{10}`$ (`FEATURE_COLUMNS`):

```math
\mathbf{x} = \big[h,\; d,\; w,\; r,\; D_{\text{km}},\; T_{\text{ff,sec}},\; k,\; T_c,\; P_{\text{mm}},\; W_{\text{kmh}}\big]^\top
```

where:
- $`h \in \{0,\dots,23\}`$ (`hour_of_day`), $`d \in \{0,\dots,6\}`$ (`day_of_week`, Monday $`=0`$, Sunday $`=6`$).
- $`w = \mathbb{I}(d \ge 5)`$ (`is_weekend`).
- $`r = \mathbb{I}\big(w = 0 \land (6 \le h \le 9 \lor 16 \le h \le 19)\big)`$ (`is_rush_hour`, computed by `is_rush_hour_flag`).
- $`D_{\text{km}} \ge 0.5`$ (`distance_km`) and $`T_{\text{ff,sec}} \ge 60.0`$ (`free_flow_duration_sec`).
- $`k \in \{0, 1, 2, 3\}`$ (`route_type` via `encode_route_type`): `0` = car / primary arterial or toll highway, `1` = secondary non-toll arterial, `2` = motorcycle / shortcut corridor, `3` = KRL / rail transit access corridor.
- $`T_c`$ (`temperature_c`, $`^\circ\text{C}`$), $`P_{\text{mm}} \ge 0`$ (`precipitation_mm`, $`\text{mm/h}`$), $`W_{\text{kmh}} \ge 0`$ (`wind_speed_kmh`, $`\text{km/h}`$).

#### Congestion Multiplier Formulation (`compute_realistic_congestion_multiplier`)
Inspired by the **Bureau of Public Roads (BPR)** link-performance function $`T = T_{\text{ff}}\left[1 + \alpha(V/C)^\beta\right]`$, bimodal urban commuter demand curves, and **Highway Capacity Manual (HCM)** inclement-weather capacity reductions, the target congestion multiplier $`\mu \in [1.0, 2.85]`$ is computed as:

```math
\mu = \operatorname{clip}\Big(1.0 + \Delta_{\text{core}} + \Delta_{\text{rain}} + \Delta_{\text{compound}} + \Delta_{\text{wind}} + \Delta_{\text{heat}} + \Delta_{\text{dist}},\; 1.0,\; 2.85\Big)
```

where each component is defined strictly as follows:

**1. Temporal Demand Profile ($`\Delta_{\text{time}}`$)**
- For weekends ($`w = 1`$):

```math
\Delta_{\text{time}} = \begin{cases} 0.26, & 12 \le h \le 20 \\ 0.14, & 9 \le h < 12 \\ 0.05, & \text{otherwise} \end{cases}
```

- For weekdays ($`w = 0`$), $`\Delta_{\text{time}}`$ follows a 24-hour bimodal rush-hour lookup table with morning peak $`0.76`$ ($`h=8`$) and evening peak $`0.84`$ ($`h=18`$), floored at $`0.42`$ whenever $`r = 1`$ and $`\Delta_{\text{time}} < 0.38`$, plus day-of-week surges:

```math
\Delta_{\text{time}} \leftarrow \Delta_{\text{time}} + \begin{cases} 0.08, & d = 4 \text{ (Friday)} \land 16 \le h \le 20 \\ 0.05, & d = 0 \text{ (Monday)} \land 6 \le h \le 9 \\ 0, & \text{otherwise} \end{cases}
```

**2. Road Complexity & Mode Sensitivity ($`\Delta_{\text{core}}`$)**
Let free-flow speed be $`v_{\text{ff}} = \dfrac{D_{\text{km}}}{T_{\text{ff,sec}} / 3600}`$ ($`\text{km/h}`$), with urban complexity offset $`\delta_{\text{urban}}`$ and mode scaling factor $`s_k`$:

```math
\delta_{\text{urban}} = \begin{cases} +0.06, & v_{\text{ff}} < 28.0 \\ -0.03, & v_{\text{ff}} > 55.0 \\ 0.0, & \text{otherwise} \end{cases}, \qquad s_k = \begin{cases} 1.00, & k = 0 \text{ (Primary Arterial / Toll)} \\ 1.08, & k = 1 \text{ (Secondary Non-Toll)} \\ 0.74, & k = 2 \text{ (Motorcycle)} \\ 0.82, & k = 3 \text{ (Transit Access)} \end{cases}
```

```math
\Delta_{\text{core}} = \Delta_{\text{time}} \cdot s_k + \mathbb{I}(\Delta_{\text{time}} \ge 0.20)\,\delta_{\text{urban}}
```

**3. Meteorological Slowdown ($`\Delta_{\text{rain}}, \Delta_{\text{compound}}, \Delta_{\text{wind}}, \Delta_{\text{heat}}`$)**
- **Precipitation impact** (active when $`P_{\text{mm}} > 0.1`$):

```math
\Delta_{\text{rain,base}} = \min\!\big(0.68,\; 0.11 + 0.16\ln(1 + P_{\text{mm}}) + 0.032\,P_{\text{mm}}\big)
```

```math
\Delta_{\text{rain}} = \begin{cases} \Delta_{\text{rain,base}} + \min(0.18,\; 0.06 + 0.02\,P_{\text{mm}}), & k = 2 \text{ (Motorcycle wet penalty)} \\ 0.72 \cdot \Delta_{\text{rain,base}}, & k = 3 \text{ (Rail access damping)} \\ \Delta_{\text{rain,base}}, & k \in \{0, 1\} \end{cases}
```

- **Rush-hour + rain compound interaction** (active when $`r = 1 \land P_{\text{mm}} > 0.4`$):

```math
\Delta_{\text{compound}} = \min\!\big(0.28,\; 0.10 + 0.025\,P_{\text{mm}}\big) \cdot \begin{cases} 0.65, & k = 3 \\ 1.00, & k \ne 3 \end{cases}
```

- **Wind & extreme heat penalties**:

```math
\Delta_{\text{wind}} = \begin{cases} \min\!\big(0.10,\; 0.005(W_{\text{kmh}} - 22.0)\big), & W_{\text{kmh}} > 22.0 \\ 0.0, & \text{otherwise} \end{cases}, \qquad \Delta_{\text{heat}} = 0.02 \cdot \mathbb{I}(T_c \ge 34.0)
```

**4. Long-Corridor Bottleneck Averaging ($`\Delta_{\text{dist}}`$)**

```math
\Delta_{\text{dist}} = -0.04 \cdot \mathbb{I}(D_{\text{km}} > 25.0 \land k \in \{0, 1\})
```

**5. Bootstrap Label Generation (`_build_record_from_weather`)**
Gaussian observation noise $`\epsilon \sim \mathcal{N}(0, 0.035^2)`$ is added to form the stored dataset target $`\tilde{\mu}`$ and realized travel duration $`T_{\text{actual,sec}}`$:

```math
\tilde{\mu} = \operatorname{clip}(\mu + \epsilon,\; 1.0,\; 2.9), \qquad T_{\text{actual,sec}} = T_{\text{ff,sec}} \cdot \tilde{\mu}
```

---

### B. Supervised Machine Learning — Random Forest Regressor
**Implementation:** [`backend/app/ml/train_model.py`](backend/app/ml/train_model.py) & [`backend/app/ml/predictor.py`](backend/app/ml/predictor.py)

#### Ensemble Bagging & Tree Splitting
`train_and_evaluate_model()` splits `traffic_dataset.csv` into an **80% training / 20% hold-out test split** (`test_size=0.20`, `random_state=42`) and trains a `RandomForestRegressor` with $`B = 120`$ bootstrap-aggregated decision trees (`n_estimators=120`, `max_depth=14`, `min_samples_split=4`, `min_samples_leaf=2`, `random_state=42`, `n_jobs=-1`).

Each decision tree $`T_b`$ recursively partitions a node $`\mathcal{D}_m`$ into $`\mathcal{D}_L(\theta)`$ and $`\mathcal{D}_R(\theta)`$ by minimizing weighted **Mean Squared Error (MSE)** impurity:

```math
G(\mathcal{D}_m, \theta) = \frac{|\mathcal{D}_L|}{|\mathcal{D}_m|}\,\text{MSE}(\mathcal{D}_L) + \frac{|\mathcal{D}_R|}{|\mathcal{D}_m|}\,\text{MSE}(\mathcal{D}_R), \qquad \text{MSE}(\mathcal{D}) = \frac{1}{|\mathcal{D}|} \sum_{i \in \mathcal{D}} \left(y_i - \bar{y}_{\mathcal{D}}\right)^2
```

At inference time (`predict_congestion_multiplier`), predictions across all $`B = 120`$ trees are averaged and bounded to $`[1.0, 3.0]`$ (falling back to `compute_realistic_congestion_multiplier` if model loading fails):

```math
\hat{y}(\mathbf{x}) = \frac{1}{B} \sum_{b=1}^{B} T_b(\mathbf{x}), \qquad \hat{\mu} = \operatorname{clip}\big(\hat{y}(\mathbf{x}),\; 1.0,\; 3.0\big)
```

#### Evaluation Metrics Reported on the Dashboard
On the $`N = \vert{}\mathcal{D}_{\text{test}}\vert{}`$ hold-out samples, the pipeline computes and persists to `model_metadata.json`:

```math
R^2 = 1 - \frac{\sum_{i=1}^{N} (y_i - \hat{y}_i)^2}{\sum_{i=1}^{N} (y_i - \bar{y})^2}, \qquad \text{Accuracy (\%)} = \operatorname{clip}\!\big(100 \cdot R^2,\; 0,\; 100\big)
```

```math
\text{MAE} = \frac{1}{N} \sum_{i=1}^{N} \left|y_i - \hat{y}_i\right|, \qquad \text{RMSE} = \sqrt{\frac{1}{N} \sum_{i=1}^{N} \left(y_i - \hat{y}_i\right)^2}
```

*(Current pre-trained artifact metrics in [`model_metadata.json`](backend/app/ml/artifacts/model_metadata.json): `2,188` total records, `1,750` train / `438` test samples, $`R^2 = 0.9762`$ (`97.62%`), $`\text{MAE} = 0.0394`$, $`\text{RMSE} = 0.0539`$, with top feature importances `precipitation_mm` $`= 0.5627`$ and `is_rush_hour` $`= 0.3283`$.)*

---

### C. Spatial Graph Routing, ML-Adjusted Multimodal ETA & Emissions
**Implementation:** [`backend/app/services/routing_service.py`](backend/app/services/routing_service.py) & [`backend/app/services/analytics_service.py`](backend/app/services/analytics_service.py)

#### 1. Spatial Distance & Global Rail Transit Graph Construction (`routing_service.py`)
- **Haversine Great-Circle Distance** ($`R = 6371.0\text{ km}`$):

```math
d(\phi_1,\lambda_1;\phi_2,\lambda_2) = 2 R \operatorname{atan2}\!\left(\sqrt{a},\; \sqrt{1 - a}\right), \quad a = \sin^2\!\left(\frac{\Delta\phi}{2}\right) + \cos\phi_1\cos\phi_2\sin^2\!\left(\frac{\Delta\lambda}{2}\right)
```

- **Global Station Candidate Scoring** (`find_candidate_stations_global` via Photon Komoot / Nominatim):

```math
\text{Score}(S) = d_{\text{orig}}(S) + 0.28\,d_{\text{target}}(S) + P_{\text{airport}}(S)
```

where $`P_{\text{airport}}(S) = 8.0`$ if $`S`$ matches an internal airport terminal label (`Terminal 1/2/3`) and $`d_{\text{orig}}(S) > 1.5\text{ km}`$.

- **Transit Leg & Dwell Times** (`build_global_transit_routes`):
  - First/last-mile access leg (`fetch_access_leg_route` comparing BRouter `shortest` vs. OSRM `driving`):

```math
t_{\text{access}} = \max\!\left(2.0,\; \frac{d_{\text{access}}}{v_{\text{eff}}} \cdot 60\right), \qquad v_{\text{eff}} = \begin{cases} 4.8\text{ km/h}, & d_{\text{access}} \le 1.2\text{ km} \\ 16.0\text{ km/h}, & d_{\text{access}} > 1.2\text{ km} \end{cases}
```

  - Rail line-haul (`fetch_brouter(..., profile="rail")`, validated up to $`4.5\times`$ straight-line inter-station distance):

```math
t_{\text{rail}} = \max\!\left(3.0,\; \frac{d_{\text{rail}}}{45.0}\cdot 60\right), \qquad t_{\text{dwell}} = \min\!\big(15.0,\; 0.75\,N_{\text{stops}}\big), \qquad T_{\text{KRL,base}} = \operatorname{round}(t_{\text{FM}} + t_{\text{rail}} + t_{\text{LM}} + t_{\text{dwell}} + 5.0)
```

- **Route Preview ML ETA Adjustment** (`_apply_ml_eta_to_routes`):
  - For road modes (`car` with $`k \in \{0,1\}`$, `motorcycle` with $`k=2`$ and baseline factors $`0.80\text{–}0.78`$ or $`32\text{ km/h}`$ shortcut speed):

```math
\text{ETA}_{\text{road}} = \max\!\big(2,\; \operatorname{round}(T_{\text{ff,min}} \cdot \hat{\mu}_k)\big)
```

  - For multimodal rail (`krl`, $`k=3`$), only first/last-mile road segments absorb full street congestion while grade-separated rail receives $`8\%`$ spillover sensitivity:

```math
\alpha_{\text{access}} = \operatorname{clip}\!\left(\frac{d_{\text{FM}} + d_{\text{LM}}}{\max(0.1,\; d_{\text{FM}} + d_{\text{LM}} + d_{\text{rail}})},\; 0.15,\; 0.65\right)
```

```math
\mu_{\text{rail}} = 1.0 + 0.08(\hat{\mu}_3 - 1.0), \qquad \mu_{\text{eff}} = \alpha_{\text{access}}\,\hat{\mu}_3 + (1 - \alpha_{\text{access}})\,\mu_{\text{rail}}, \qquad \text{ETA}_{\text{krl}} = \max\!\big(3,\; \operatorname{round}(T_{\text{ff,min}} \cdot \mu_{\text{eff}})\big)
```

#### 2. Multi-Modal DSS Speed, Intersection Delay, Emissions & Exposure (`analytics_service.py`)
Inside `AnalyticsService.evaluate_options`, separate ML congestion multipliers are predicted for each mode ($`\hat{\mu}_{\text{car}}`$ with $`k=0`$, $`\hat{\mu}_{\text{moto}}`$ with $`k=2`$, $`\hat{\mu}_{\text{krl}}`$ with $`k=3`$, and $`\hat{\mu}_{\text{sel}}`$ for the user-selected mode). Let $`I_{\text{rush}} = (\hat{\mu}_{\text{sel}} \ge 1.38)`$, intersection count $`N_{\text{lights}} = \max(2, \lfloor D_{\text{km}} / 1.5 \rfloor)`$, and per-light delay $`d_{\text{light}} = 2.2\text{ min}`$ if $`I_{\text{rush}}`$ else $`1.1\text{ min}`$. Driver skill personas apply $`(\gamma_v, \gamma_L, \rho_{\text{skill}})`$:
- `pro`: $`(1.35,\; 0.55,\; +0.20)`$
- `normal`: $`(1.00,\; 1.00,\; 0.00)`$
- `beginner`: $`(0.85,\; 1.25,\; -0.15)`$

Mode travel times ($`\text{min}`$), tailpipe $`\text{CO}_2`$ ($`\text{g}`$), and in-transit $`\text{PM}_{2.5}`$ exposure ($`\mu\text{g/m}^3`$) are computed from $`\text{PM}_{2.5,\text{amb}} = \lfloor 90\,\hat{\mu}_{\text{sel}} \rfloor`$:

| Mode | Speed / Access Model | Total Duration $`T_m`$ ($`\text{min}`$) | $`\text{CO}_2`$ ($`\text{g}`$) | $`\text{PM}_{2.5}`$ Exposure ($`\mu\text{g/m}^3`$) |
| :--- | :--- | :--- | :--- | :--- |
| **Private Car** (`car`) | $`v_{\text{car}} = \max\!\left(11.0,\; \dfrac{28.0}{\hat{\mu}_{\text{car}}^{0.75}}\right)\gamma_v`$ | $`\dfrac{D_{\text{km}}}{v_{\text{car}}}\cdot 60 + N_{\text{lights}}\,d_{\text{light}}\,\gamma_L + T_{\text{park}}`$ ($`T_{\text{park}} = 8`$ if `pro`, else $`12`$) | $`192 \cdot D_{\text{km}}`$ | $`0.20 \cdot \text{PM}_{2.5,\text{amb}}`$ |
| **Motorcycle** (`motorcycle`) | $`v_{\text{moto}} = \max\!\left(16.0,\; \dfrac{39.0}{\hat{\mu}_{\text{moto}}^{0.48}}\right)\gamma_v`$ | $`\dfrac{D_{\text{km}}}{v_{\text{moto}}}\cdot 60 + 0.4\,N_{\text{lights}}\,\gamma_L + 4.0`$ | $`103 \cdot D_{\text{km}}`$ | $`1.00 \cdot \text{PM}_{2.5,\text{amb}}`$ |
| **KRL / Rail Transit** (`krl`) | $`T_{\text{acc}} = 18.0\,(0.65 + 0.35\,\hat{\mu}_{\text{krl}})`$, $`v_{\text{rail}} = 42.0`$ | $`T_{\text{acc}} + H + \dfrac{D_{\text{km}}}{42.0}\cdot 60 + 6.0`$ ($`H = 5`$ if $`I_{\text{rush}}`$, else $`9`$) | $`28 \cdot D_{\text{km}}`$ | $`0.45 \cdot \text{PM}_{2.5,\text{amb}}`$ |

- **Multi-Criteria Mode Recommendation:**

```math
m^* = \arg\min_{m \in \{\text{motorcycle, car, krl}\}} \left(0.65\,P_m(\text{Late}) + 0.35\,\frac{\text{CO}_{2,m}}{1000}\right)
```

- **Optimal Earlier Departure Savings** (evaluating $`h_{\text{early}} = \max(5, h_{\text{dep}} - 1)`$ when $`\hat{\mu}_{\text{sel}} > 1.25`$):

```math
\Delta T_{\text{saved}} = \left\lfloor T_{\text{car}} \cdot \frac{\hat{\mu}_{\text{sel}} - \hat{\mu}_{\text{early}}}{\max(1.0,\; \hat{\mu}_{\text{sel}})} \right\rfloor
```

---

### D. Probabilistic Traffic Modeling — Markov Chain & Hidden Markov Model
**Implementation:** [`backend/app/services/analytics_service.py`](backend/app/services/analytics_service.py) (`compute_markov_hmm_state` & `evaluate_options`)

#### 1. ML-Modulated Discrete-Time Markov Chain (DTMC)
The road network transitions across three latent traffic states $`\mathcal{S} = \{0:\text{Free-Flow},\; 1:\text{Moderate},\; 2:\text{Congested}\}`$ satisfying the first-order Markov property $`P(X_{t+1}=j \mid X_t=i, \dots, X_0) = P(X_{t+1}=j \mid X_t=i) = A_{ij}`$.

A composite congestion-weather severity index $`p \in [0.05, 0.95]`$ couples the ML-predicted congestion multiplier $`\hat{\mu}`$ and live precipitation $`P_{\text{mm}}`$:

```math
c_{\text{score}} = \operatorname{clip}\!\left(\frac{\hat{\mu} - 1.0}{1.45},\; 0.0,\; 1.0\right), \quad r_{\text{score}} = \min\!\left(1.0,\; \frac{P_{\text{mm}}}{10.0}\right), \quad p = \operatorname{clip}\!\big(0.75\,c_{\text{score}} + 0.25\,r_{\text{score}},\; 0.05,\; 0.95\big)
```

The transition matrix $`A \in \mathbb{R}^{3\times 3}`$ is dynamically constructed and row-normalized ($`\tilde{A}_{ij} = A_{ij} / \sum_{k=0}^2 A_{ik}`$):

```math
A = \begin{bmatrix}
\max(0.12,\; 0.78 - 0.58p) & \min(0.55,\; 0.18 + 0.36p) & \max(0.02,\; 1 - A_{00} - A_{01}) \\
\max(0.08,\; 0.44 - 0.34p) & 0.36 & \max(0.05,\; 1 - A_{10} - A_{11}) \\
\max(0.04,\; 0.24 - 0.19p) & \max(0.14,\; 0.40 - 0.20p) & \max(0.10,\; 1 - A_{20} - A_{21})
\end{bmatrix}
```

The **stationary distribution** $`\boldsymbol{\pi} = [\pi_0, \pi_1, \pi_2]`$ satisfying $`\boldsymbol{\pi}\tilde{A} = \boldsymbol{\pi}`$ and $`\sum_{i=0}^2 \pi_i = 1`$ is solved via 40 steps of power iteration from $`\boldsymbol{\pi}^{(0)} = [\tfrac{1}{3}, \tfrac{1}{3}, \tfrac{1}{3}]`$:

```math
\boldsymbol{\pi}^{(k+1)} = \boldsymbol{\pi}^{(k)} \tilde{A}, \qquad k = 0, \dots, 39
```

#### 2. Hidden Markov Model (HMM) & Delay Risk $`P(\text{Late})`$
Each hidden traffic state emits a binary arrival outcome in $`\mathcal{O} = \{0:\text{On-Time},\; 1:\text{Delayed}\}`$. With rush-hour shift $`\delta_{\text{rush}} = 0.05 \cdot \mathbb{I}(I_{\text{rush}})`$, the $`3 \times 2`$ emission probability matrix $`B_{i,o} = P(Y_t = o \mid X_t = i)`$ is:

```math
b_0 = \min(0.25,\; 0.07 + 0.08\,r_{\text{score}} + \delta_{\text{rush}}), \quad b_1 = \min(0.65,\; 0.28 + 0.22\,p + \delta_{\text{rush}}), \quad b_2 = \min(0.94,\; 0.62 + 0.26\,p + \delta_{\text{rush}})
```

```math
B = \begin{bmatrix} 1 - b_0 & b_0 \\ 1 - b_1 & b_1 \\ 1 - b_2 & b_2 \end{bmatrix}
```

Using the dominant ML-indicated state $`s^* = 2`$ if $`\hat{\mu} \ge 1.55`$ (else $`1`$ if $`\hat{\mu} \ge 1.25`$, else $`0`$) and observation index $`o^* = \mathbb{I}(\hat{\mu} \ge 1.45 \lor P_{\text{mm}} > 2.0)`$, the engine computes the 3-step joint trajectory likelihood and bounded **Hidden State Risk** $`R_{\text{HMM}}`$:

```math
\mathcal{L}_{3} = P(Y_{1:3}=o^*, X_{1:3}=s^*) = \pi_{s^*} B_{s^*, o^*} \left(\tilde{A}_{s^*, s^*} B_{s^*, o^*}\right)^2, \qquad R_{\text{HMM}} = \operatorname{clip}\!\big(\pi_2 + 0.42\,\pi_1,\; 0.04,\; 0.98\big)
```

Finally, letting $`\Delta t_{\text{avail}} = t_{\text{target}} - t_{\text{dep}}`$ and mode time buffer $`\Delta t_{\text{buf},m} = \Delta t_{\text{avail}} - T_m`$, mode-specific late-arrival probabilities $`P_m(\text{Late})`$ are:

```math
P_{\text{car}}(\text{Late}) = \begin{cases}
0.99, & \Delta t_{\text{avail}} \le 0 \\
\min(0.99,\; 0.86 + 0.12\,R_{\text{HMM}}), & \Delta t_{\text{buf,car}} < 0 \\
\operatorname{clip}(0.45 + 0.35\,R_{\text{HMM}} - \rho_{\text{skill}},\; 0.15,\; 0.95), & 0 \le \Delta t_{\text{buf,car}} < 15 \\
\operatorname{clip}(0.10 + 0.25\,R_{\text{HMM}} - \rho_{\text{skill}},\; 0.04,\; 0.75), & \Delta t_{\text{buf,car}} \ge 15
\end{cases}
```

```math
P_{\text{moto}}(\text{Late}) = \begin{cases}
0.95, & \Delta t_{\text{avail}} \le 0 \\
\min(0.98,\; 0.82 + 0.14\,R_{\text{HMM}}), & \Delta t_{\text{buf,moto}} < 0 \\
\operatorname{clip}(0.32 + 0.28\,R_{\text{HMM}} - \rho_{\text{skill}},\; 0.10,\; 0.90), & 0 \le \Delta t_{\text{buf,moto}} < 10 \\
\operatorname{clip}(0.08 + 0.18\,R_{\text{HMM}} - \rho_{\text{skill}},\; 0.04,\; 0.60), & \Delta t_{\text{buf,moto}} \ge 10
\end{cases}
```

```math
P_{\text{krl}}(\text{Late}) = \operatorname{clip}\!\big(0.08 + 0.14\,R_{\text{HMM}},\; 0.06,\; 0.45\big)
```

---

## 3. REST API Endpoints & Automated 24-Hour Retraining Pipeline

### API Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Service health check (`status`, `engine`, active services). |
| `POST` | `/api/preview` | Computes multimodal route candidates (`car`, `motorcycle`, `krl`), adjusts ETAs via `RandomForestRegressor`, and logs primary telemetry. |
| `POST` | `/api/analyze` | Fetches live Open-Meteo weather, runs ML + Markov Chain/HMM risk evaluation, scores all 3 modes, and returns optimal departure advice. |
| `GET` | `/api/ml/status` | Returns active model metrics ($`R^2`$, accuracy %, MAE, RMSE), feature importances, and live dataset counts (`total_records`, `recent_24h_records`, `recent_7d_records`). |
| `POST` | `/api/ml/retrain` | Triggers `refresh_daily_weather_data()` + `RandomForestRegressor` retraining and hot-reloads the model into memory. |
| `POST` | `/api/auth/register` | Optional MySQL user registration (`SHA-256` password hash in `smart_commute.users`). |
| `POST` | `/api/auth/login` | Optional MySQL user authentication. |

### Thread-Safe Locking, Artifacts & 24-Hour Background Scheduler
- **Pre-included Artifacts & Data**:
  - [`backend/app/ml/data/traffic_dataset.csv`](backend/app/ml/data/traffic_dataset.csv): Pre-bootstrapped traffic-weather dataset (automatically regenerated if missing or `< 1,500` rows).
  - [`backend/app/ml/artifacts/commute_model.joblib`](backend/app/ml/artifacts/commute_model.joblib) & [`backend/app/ml/artifacts/model_metadata.json`](backend/app/ml/artifacts/model_metadata.json): Pre-trained Random Forest artifact and evaluation metadata loaded on FastAPI startup via `initialize_ml_engine()`.
- **Concurrency & Atomic Writes**:
  - `DATASET_LOCK` (`data_pipeline.py`) serializes CSV reads/appends from live telemetry and daily weather syncs.
  - `TRAINING_LOCK` (`train_model.py`) prevents concurrent retraining collisions; artifacts are written to hidden `.tmp` files and swapped atomically with `os.replace()`.
  - `_MODEL_LOCK` (`predictor.py`) guards in-memory `_model` inference and hot-reloading.
- **24-Hour Scheduler (`backend/app/main.py`)**:
  - FastAPI `lifespan` schedules `_run_scheduled_retrain` every `24` hours using `APScheduler`'s `AsyncIOScheduler` (falling back to an `asyncio.sleep(86400)` background task if `apscheduler` is absent), executing training and reloading off the event loop via `asyncio.to_thread()`.

---

## 4. Installation & Setup Guide

### 1. Clone the Repository
```bash
git clone https://github.com/benedictoctavian12/smart-commute.git
cd smart-commute
```

### 2. Backend Setup (Python 3.10+)
```bash
cd backend
python -m venv venv
source venv/bin/activate      # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Optional environment configuration (the core routing, weather, and ML features run out-of-the-box without API keys):
```bash
cp .env.example .env          # Edit TOMTOM_API_KEY or PROJECT_NAME if needed
```

Start the FastAPI backend server (`[http://127.0.0.1:8000](http://127.0.0.1:8000)`):
```bash
python run.py
# Or directly with Uvicorn:
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
API interactive docs are available at `[http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)`.

*(Optional)* If using `/api/auth/register` and `/api/auth/login`, ensure local MySQL (e.g., XAMPP) is running on `localhost` with database `smart_commute` and a `users` table (`id`, `full_name`, `email`, `password_hash`).

### 3. Frontend Setup (Node.js 18+)
Open a second terminal from the repository root:
```bash
cd frontend
npm install
npm run dev
```
The React + Vite simulator will launch at `http://localhost:5173` and connect to `BACKEND_BASE_URL = "[http://127.0.0.1:8000](http://127.0.0.1:8000)"` ([`frontend/src/api/client.js`](frontend/src/api/client.js)).