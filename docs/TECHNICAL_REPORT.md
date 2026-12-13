# Technical Report: Design and Implementation of a Modular Frontend Architecture for Edge-Based Time-Series Drowsiness Detection

**Course:** Advanced Frontend  
**Assignment:** Assignment 1 — Design and Implementation of a Modular Frontend Application Architecture  
**Application:** EdgeDrowse Analytics (React 18 + TypeScript + Redux Toolkit + Vite)  
**Aligned Dissertation Topic:** *Intelligent methods for edge-based time series analysis for drowsiness detection*

---

## 1. Introduction and Requirements Analysis

### 1.1 Domain Context
Driver and operator fatigue accounts for a substantial share of severe transportation and industrial incidents. Modern drowsiness detection systems are shifting from cloud-dependent video pipelines toward **edge-based time-series analysis**, where quantized deep learning and kernel-based models run directly on constrained hardware (such as NVIDIA Jetson Orin Nano, Raspberry Pi 5 + Hailo-8L, Coral Edge TPU, STM32N6, and ESP32-S3 microcontrollers). These edge nodes continuously evaluate multi-modal temporal streams—including Eye Aspect Ratio (`EAR`), Percentage of Eyelid Closure (`PERCLOS`), head-nod pitch kinematics, Heart Rate Variability (`HRV RMSSD`), and electroencephalogram (`EEG Theta/Alpha`) spectral ratios—within strict sub-20 ms inference budgets.

To supervise, calibrate, and evaluate such edge deployments during dissertation research and fleet operations, a web-based analytics and device management Single Page Application (**EdgeDrowse Analytics**) was designed and implemented. Rather than treating the frontend as a monolithic script of tightly coupled components, the project applies modern SPA architectural discipline so that functional modules can evolve independently.

### 1.2 Functional Requirements
The system satisfies all five core functional domains specified in the Assignment 1 problem statement:

1. **User Authentication and Profile Management (`auth`):** Role-based session gate supporting three operational personas (*Lead ML Researcher*, *Fleet Safety Operator*, *Embedded Edge Engineer*), editable institutional profile metadata, and sign-out verification.
2. **Fleet Dashboard and Analytics (`dashboard`):** Executive KPIs (active edge nodes, fleet mean inference latency, 24-hour processed edge sample volume, unacknowledged alert count), a 24-hour circadian drowsiness trend chart, and a Pareto benchmark comparing quantized edge architectures (`TinyTCN-INT8`, `1D-CNN-FP16`, `BiLSTM-Pruned`, `MiniRocket-MCU`).
3. **Edge Device & Monitoring Session Management (`edgeNodes`):** Provisioning new edge devices, selecting an active monitoring session, calibrating per-subject `EAR` baselines, and performing over-the-air (OTA) deployment of quantized models.
4. **Time-Series Data Visualization (`telemetry`):** Interactive multi-channel charting with dynamic `ReferenceLine` cutoffs, scenario stress simulation (*Nominal*, *Gradual Night Fatigue*, *Acute Microsleep Burst*, *Noisy Sensor*), live 1 Hz streaming, and sliding-window Exponential Moving Average (`EMA`) denoising.
5. **Notifications and Detection Settings (`alertsSettings`):** Filterable drowsiness incident feed with acknowledgement workflows, live hyperparameter sliders (`drowsinessThreshold`, `earThreshold`, `perclosThreshold`, `windowSizeSec`), and a REST API Chaos & Latency simulator (`HTTP 503` toggle + configurable network delay) for demonstrating deterministic async error recovery.

### 1.3 Non-Functional & Architectural Requirements
- **Modularity & Low Coupling:** Feature slices must own their UI, state, and containers without importing internal implementation details of sibling features.
- **Strict Separation of Concerns:** Presentational rendering must be decoupled from Redux state access, sliding-window signal math, and REST API transport.
- **Predictable Asynchronous Lifecycles:** Every remote operation must explicitly model `idle`, `loading`, `succeeded`, and `failed` states with recoverable user feedback.
- **Type Safety & Testability:** End-to-end TypeScript strict mode (`noUnusedLocals`, `strict: true`) and isolated store/service unit testing via Dependency Injection.

---

## 2. Architectural Design (Task 1)

### 2.1 Feature-Based Modular Architecture
The codebase is organized into three explicit architectural rings inside `src/`:

```text
src/
├── app/                 # Composition root: store, DI ServiceContext, AppLayout, global CSS
├── features/            # 5 autonomous domain modules exposing public index.ts barrels
│   ├── auth/
│   ├── dashboard/
│   ├── telemetry/
│   ├── edgeNodes/
│   └── alertsSettings/
└── shared/              # Domain types, IEdgeApiService, reusable hooks, stateless UI primitives
```

Each feature package adheres to a uniform internal structure:
- `model/*Slice.ts` — Redux Toolkit slice, async thunks, and memoized `createSelector` queries.
- `components/*Presenter.tsx` — Pure presentational React components driven solely by props.
- `containers/*Container.tsx` — Smart orchestration components bridging Redux, custom hooks, and Presenters.
- `index.ts` — Public barrel API; external modules may only import symbols exported here.

### 2.2 Container / Presenter Pattern
Inside every feature, UI rendering is strictly isolated from state orchestration:
- **Presenters** (`DashboardPresenter`, `TelemetryPresenter`, `EdgeNodesPresenter`, `AlertsListPresenter`, `SettingsFormPresenter`, `AuthLoginPresenter`, `ProfilePresenter`) contain zero imports from `@/app/store`, `react-redux`, or `edgeApiService`. They accept immutable view data and typed event callbacks (`onDeployModel`, `onAcknowledge`, `onChangeSetting`). Consequently, Presenters are trivial to reason about, reuse, or render in isolation.
- **Containers** (`DashboardContainer`, `TelemetryContainer`, `EdgeNodesContainer`, `AlertsSettingsContainer`, `AuthGateContainer`, `ProfilePanelContainer`) subscribe to Redux selectors, trigger `createAsyncThunk` dispatches in `useEffect` or event handlers, execute shared signal-processing hooks, and wrap Presenters inside `<AsyncStateBoundary>`.

### 2.3 Dependency Injection (DI) Strategy
To prevent hard-coded coupling between business logic and the REST data source, **two complementary DI mechanisms** are employed:
1. **Redux Thunk `extraArgument` Injection:** In `src/app/store.ts`, `createAppStore(apiService = edgeApiService)` injects `{ api: apiService }` into Redux Toolkit's thunk middleware (`ThunkApiConfig`). Every async thunk accesses `extra.api.*` instead of importing a concrete singleton. During unit testing (`src/__tests__/architectureAndState.test.ts`), fresh `EdgeApiService` instances configured with `latencyMs: 5` or `simulateError: true` are injected per test suite without module mocking hacks.
2. **React Context Provider (`ServiceProvider`):** In `src/app/providers/ServiceContext.tsx`, `ServiceProvider` exposes `useServices()` to shell/container components (e.g., toggling simulated API chaos latency directly on the injected `IEdgeApiService` contract).

### 2.4 Component Responsibilities & Diagram
Refer to `docs/architecture-diagram.svg` and `docs/ARCHITECTURE.md` for the visual component hierarchy and sequence diagrams illustrating how UI events propagate through Containers, Redux Toolkit slices, and the injected `EdgeApiService`.

---

## 3. Implementation & Separation of Concerns (Task 2)

### 3.1 Separation Across UI, Business Logic, and Data Access
1. **Data Access Layer (`src/shared/api/`):**
   - `IEdgeApiService` defines an explicit TypeScript interface for all asynchronous endpoints (`/auth`, `/dashboard`, `/edgeNodes`, `/telemetry`, `/alerts`, `/settings`).
   - `mockDatabase.ts` houses realistic edge model specifications (`TinyTCN-INT8`: 5.8 ms / 148 KB / F1 0.942; `1D-CNN-FP16`: 9.2 ms / 312 KB / F1 0.924; `BiLSTM-Pruned`: 16.5 ms / 640 KB / F1 0.953; `MiniRocket-MCU`: 3.4 ms / 76 KB / F1 0.901) and a deterministic physiological signal synthesizer (`generateSingleSample`, `generateTimeSeriesWindow`) that correlates `EAR`, `PERCLOS`, `HeadPitch`, `HRV RMSSD`, and `EEG Theta/Alpha` curves.
2. **Domain Business Logic & Reusable Hooks (`src/shared/hooks/`):**
   - `useSlidingWindowAnalysis.ts` delegates computation to a pure, testable function `computeSlidingWindowMetrics(samples, settings)`. It slices the active window (`15s | 30s | 60s`), computes an Exponential Moving Average (`EMA`, $\alpha = 0.35$) over raw `EAR` values, calculates `p95` edge inference latency, and counts threshold breaches and microsleep episodes.
   - `useTimeSeriesStream.ts` encapsulates a leak-free `setInterval` 1 Hz telemetry emitter using stable `useRef` callbacks so interval timers do not thrash on every sample tick.
   - `useDebouncedCallback.ts` provides reusable debouncing for rapid user input.
3. **Reusable UI Primitives (`src/shared/ui/`):**
   - `AsyncStateBoundary.tsx` standardizes loading skeletons, inline background-refresh indicators, and accessible `role="alert"` error cards with retry triggers across all five features.
   - `Panel.tsx`, `StatCard.tsx`, and `Badge.tsx` enforce visual consistency across the dark-scientific telemetry interface.

---

## 4. Global & Asynchronous State Management (Task 3)

### 4.1 Redux Toolkit Store & Async Thunk Lifecycle
The global store (`src/app/store.ts`) combines five domain reducers (`auth`, `dashboard`, `telemetry`, `edgeNodes`, `alertsSettings`). Every asynchronous slice models explicit state transitions:

- **`pending`:** Sets `status = 'loading'` (or `busyNodeId` / `settingsSaving` for granular mutations) and clears previous `error` messages. `AsyncStateBoundary` displays animated shimmer skeletons on initial load or a non-blocking refresh banner when stale data already exists.
- **`fulfilled`:** Sets `status = 'succeeded'` and commits normalized payload data immutably via Immer inside Redux Toolkit.
- **`rejected`:** Captures `rejectWithValue(...)` error payloads, sets `status = 'failed'`, and renders a diagnostic error card with a **Retry Request** button.

To demonstrate and test this lifecycle reliably during live oral defense, the application includes an **API Chaos Pill** in the top navigation bar (`API: 320ms OK` / `API: HTTP 503 Chaos ON`) and latency presets (`150ms`, `450ms`, `1200ms`) inside `Alerts & Thresholds`.

### 4.2 Communication Between Independent Components (Task 3.4)
Three cross-feature interactions prove predictable state propagation without direct imports between Presenters:

1. **Edge Nodes &rarr; Telemetry + Dashboard + Alerts:** Selecting a device or deploying a new quantized model in `EdgeNodesContainer` updates `edgeNodes.selectedNodeId` and `node.activeModel`. `selectFleetMeanLatencyMs` (memoized via `createSelector`) automatically updates the KPI card in `DashboardContainer`, `EdgeNodesContainer` dispatches an OTA deployment notification into `alertsSettings`, and `TelemetryContainer` fetches the newly selected node's time-series window.
2. **Alerts & Thresholds &rarr; Telemetry + Dashboard:** Moving the `drowsinessThreshold` or `windowSizeSec` control in `SettingsFormPresenter` updates `alertsSettings.settings`. Immediately, `TelemetryPresenter` shifts the dashed `ReferenceLine` on the Recharts `ComposedChart`, `useSlidingWindowAnalysis` recomputes breach counts, and `DashboardContainer` updates the count of nodes currently breaching cutoff.
3. **Live Telemetry Stream &rarr; Alerts Center &rarr; AppLayout Header:** While the 1 Hz stream is active in `TelemetryContainer`, whenever a newly synthesized sample breaches `settings.drowsinessThreshold` (guarded by a 10-second per-node cooldown), `TelemetryContainer` dispatches `pushRealtimeAlert` into `alertsSettings` and `updateNodeLiveMetrics` into `edgeNodes`, dynamically updating the unread notification badge in `AppLayout`.

---

## 5. Architectural Evaluation (Task 4)

### 5.1 Explanation of Selected Patterns
Combining **Feature-Based Modularity** with **Container/Presenter** and **Redux Toolkit** aligns structural boundaries with business capabilities rather than technical file types. Because `auth`, `dashboard`, `telemetry`, `edgeNodes`, and `alertsSettings` each encapsulate their own slice, selectors, containers, and presenters, multiple developers can work concurrently on separate features with minimal merge conflicts.

### 5.2 Scalability and Maintainability Bottlenecks
While the architecture cleanly isolates modules, several scalability considerations arise as the system grows toward real-world edge fleet scale:
1. **High-Frequency Time-Series Rendering (>20 Hz):** Currently, simulated samples arrive at 1 Hz and `telemetrySlice` caps the buffer at 90 samples. If real WebSocket streams push 50 Hz–250 Hz `EEG`/`EOG` packets across multiple channels, dispatching a Redux action per raw sample would saturate React reconciliation. *Mitigation:* Buffer incoming WebSocket packets in a mutable ring buffer or Web Worker, compute sliding-window downsampling (LTTB) off the main thread, and flush batched frames to Redux/Canvas at 5–10 Hz.
2. **Bundle Size & Code Splitting:** Importing `recharts` eagerly into the main bundle increases initial JavaScript parse time. *Mitigation:* Wrap `DashboardContainer` and `TelemetryContainer` in `React.lazy()` + `<Suspense>` at the route level in `App.tsx`.
3. **Server State Caching vs. Client State:** Currently, `createAsyncThunk` manages REST caching manually (`if (status === 'idle')`). *Mitigation:* At 50+ endpoints, migrating pure server-cache queries to **RTK Query** would eliminate boilerplate status flags and add automatic tag-based invalidation while keeping the exact same Redux store.

### 5.3 Comparative Analysis: Chosen Architecture vs. Alternative Architecture

| Evaluation Dimension | **Chosen:** Feature-Based + Container/Presenter + Redux Toolkit | **Alternative:** Technical-Layered (`components/`, `hooks/`, `context/`) + React Context API |
| :--- | :--- | :--- |
| **Module Isolation** | High — Features expose explicit `index.ts` barrels; cross-feature dependencies are visible at import boundaries. | Low-to-Medium — Grouping by file type (`all components/`, `all contexts/`) scatters a single feature across 4–5 folders. |
| **Re-render Performance** | High — `useSelector` + memoized `createSelector` trigger re-renders only for components subscribed to changed slice fields. | Degrades at scale — Updating one field in a shared Context value re-renders every consumer unless split into many nested Providers ("Provider Hell"). |
| **Async State Traceability** | High — Redux DevTools records time-travel action logs (`pending`/`fulfilled`/`rejected`) across cross-feature workflows. | Low — Custom `useReducer` + `useEffect` inside Context lacks standardized middleware, devtools inspection, or unified thunk cancellation. |
| **Testing & DI** | High — `createAppStore(mockApi)` tests complete async workflows deterministically in Node/jsdom without mounting DOM trees. | Moderate — Testing requires wrapping components in multiple Context Providers and mocking `fetch` globally. |
| **Boilerplate & Learning Curve** | Moderate — Requires understanding slices, thunks, and container/presenter boundaries (~15% more initial files). | Low initially — Faster for tiny 2-page apps, but rapidly accumulates technical debt as cross-module state grows. |

### 5.4 Justification of Technology Decisions
- **React 18 + TypeScript (Strict Mode):** Provides compile-time guarantees across complex multi-modal telemetry payloads (`TelemetrySample`, `EdgeNode`, `EdgeModelSpec`), preventing silent unit or field mismatches between Edge hardware specs and UI charts.
- **Redux Toolkit (`@reduxjs/toolkit`):** Eliminates legacy Redux boilerplate while providing `createAsyncThunk`, Immer-powered immutable updates, `createSelector` memoization, and built-in `thunk.extraArgument` Dependency Injection.
- **Recharts:** Declarative SVG charting integrates seamlessly with React props and dynamic `ReferenceLine` overlays for visualizing real-time threshold changes.
- **Vitest + React Testing Library:** Fast Vite-native test execution verifying async state transitions, error recovery, cross-feature reactivity, and sliding-window signal mathematics.

---

## 6. Verification Summary & Oral Defense Guide

### 6.1 Automated Verification
All architectural invariants and async lifecycles are verified automatically in `src/__tests__/architectureAndState.test.ts`:
1. `idle -> loading -> succeeded` async thunk transitions via injected `EdgeApiService`.
2. Simulated `HTTP 503` failure handling (`loading -> failed`) and clean retry recovery.
3. Cross-feature reactivity (OTA model swap updating fleet mean latency, real-time alert creation incrementing/decrementing unread badges, threshold updates).
4. Pure sliding-window signal math (`EMA` filtering, `PERCLOS`, `p95` latency, breach detection).

### 6.2 5–7 Minute Oral Defense Walkthrough
1. **Minute 1 — Domain & Architecture Overview:** Present [docs/architecture-diagram.svg](./architecture-diagram.svg) and walk through the 4-layer design (`src/app`, `src/features`, `src/shared`, Context + Redux DI).
2. **Minute 2 — Dashboard & Edge Models:** On **Dashboard**, show the 24h circadian trend and the Model Benchmark ranking (`BiLSTM-Pruned`, `TinyTCN-INT8`, `1D-CNN-FP16`, `MiniRocket-MCU`) alongside live fleet KPIs.
3. **Minute 3 — Live Time-Series & Sliding Window:** Open **Telemetry**, switch scenarios to *Microsleep burst*, toggle `EAR` vs `EEG & HRV` vs `Pitch & Latency`, and observe live 1 Hz streaming + EMA smoothing.
4. **Minute 4 — Cross-Feature State Reactivity:** In **Devices**, swap a node's quantized model and note the automatic alert badge increment in the header and updated `Avg. inference latency` on **Dashboard**. Then adjust `Drowsiness score cutoff` in **Alerts & Settings** and verify the chart cutoff line in **Telemetry** shifts immediately.
5. **Minute 5 — Async Error & Loading States:** Toggle the **`320ms` / `503 Error`** button in the top masthead, trigger **Refresh** to show the `AsyncStateBoundary` error screen, toggle back off, and click **Try again** to demonstrate predictable recovery.
