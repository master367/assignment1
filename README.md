# EdgeDrowse Analytics

> **Modular React SPA for Edge-Based Time-Series Analysis and Drowsiness Detection**  
> Built for **Advanced Frontend — Assignment 1** and aligned with the Master's dissertation:  
> *"Intelligent methods for edge-based time series analysis for drowsiness detection"*

![System Architecture Diagram](./docs/architecture-diagram.svg)

---

## Key Features & Modules

1. **Authentication & Researcher Profile (`src/features/auth/`)** — Institutional role-based login gate (*Lead ML Researcher*, *Fleet Safety Operator*, *Embedded Edge Engineer*), editable profile metadata, and sign-out verification.
2. **Fleet Dashboard & Edge Benchmarks (`src/features/dashboard/`)** — Executive KPIs, 24-hour circadian drowsiness trend, and Edge AI Pareto benchmark comparing `TinyTCN-INT8`, `1D-CNN-FP16`, `BiLSTM-Pruned`, and `MiniRocket-MCU`.
3. **Time-Series Telemetry Explorer (`src/features/telemetry/`)** — Live 1 Hz simulated edge sensor streaming (`EAR`, EMA-filtered `EAR`, `PERCLOS`, `Head Pitch`, `HRV RMSSD`, `EEG Theta/Alpha Ratio`, `Inference Latency ms`) with scenario stress profiles and dynamic threshold overlays.
4. **Edge Nodes & OTA Model Management (`src/features/edgeNodes/`)** — Register new edge hardware, calibrate per-subject baseline `EAR`, and hot-swap quantized inference models OTA.
5. **Alerts & Detection Thresholds (`src/features/alertsSettings/`)** — Filterable drowsiness incident feed, hyperparameter sliders (`drowsinessThreshold`, `earThreshold`, `windowSizeSec`), and a live **REST API Chaos & Latency Simulator** (`HTTP 503` toggle) to demonstrate loading skeletons and error recovery.

---

## Project Structure

```text
assignment1/
├── docs/
│   ├── architecture-diagram.svg   # Vector system architecture diagram
│   ├── ARCHITECTURE.md            # Component responsibilities & Mermaid sequence flows
│   └── TECHNICAL_REPORT.md        # 5–7 page academic technical report (Tasks 1–4)
├── src/
│   ├── app/
│   │   ├── layout/                # AppLayout shell & ArchitectureView
│   │   ├── providers/             # ServiceContext (Dependency Injection)
│   │   ├── styles/                # Dark-scientific CSS design system
│   │   ├── App.tsx                # Root composition
│   │   ├── hooks.ts               # Typed Redux hooks
│   │   └── store.ts               # Redux Toolkit store + thunk extraArgument DI
│   ├── features/
│   │   ├── auth/                  # model/, components/ (Presenters), containers/, index.ts
│   │   ├── dashboard/             # model/, components/ (Presenters), containers/, index.ts
│   │   ├── telemetry/             # model/, components/ (Presenters), containers/, index.ts
│   │   ├── edgeNodes/             # model/, components/ (Presenters), containers/, index.ts
│   │   └── alertsSettings/        # model/, components/ (Presenters), containers/, index.ts
│   ├── shared/
│   │   ├── api/                   # EdgeApiService (IEdgeApiService) & mockDatabase
│   │   ├── hooks/                 # useTimeSeriesStream, useSlidingWindowAnalysis, useDebouncedCallback
│   │   ├── types/                 # Domain & thunk TypeScript contracts
│   │   └── ui/                    # AsyncStateBoundary, Panel, StatCard, Badge
│   └── __tests__/                 # Vitest async state, DI & signal-processing tests
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Installation & Execution

### Prerequisites
- **Node.js `>= 20`** (verified with `v22.12.0` via `nvm`)
- **npm `>= 10`**

### Setup & Run

```bash
# 1. Select Node 22 (if using nvm on Windows)
nvm use 22.12.0

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev
```

### Verification Commands

```bash
# TypeScript strict type-checking
npm run typecheck

# Run automated architecture, async state, and sliding-window tests
npm test

# Build optimized production bundle (outputs to dist/)
npm run build
```

---

## Deliverables Index
- **System Architecture Diagram:** [docs/architecture-diagram.svg](./docs/architecture-diagram.svg)
- **Architecture & Sequence Specification:** [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- **Technical Report (5–7 Pages):** [docs/TECHNICAL_REPORT.md](./docs/TECHNICAL_REPORT.md)
