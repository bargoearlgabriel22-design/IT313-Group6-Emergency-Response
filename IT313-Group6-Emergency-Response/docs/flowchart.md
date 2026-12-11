# Final PIT System Architecture & Data Flow

**Project:** Community Emergency Response Assistant (`IT313-Group6-Emergency-Response`)  
**Stack:** React Native (Expo Router) · Redux Toolkit (Reducers) · Redux-Saga · Service Layer · `useState` / `useEffect` · Supabase PostgreSQL · Native Call/SMS/Maps (`Linking`) · Expo EAS Build (Android APK)

---

## 1. End-to-End Architecture Flowchart (4 Slices · 4 Sagas · 4 Supabase Tables)

```mermaid
flowchart TD
    subgraph UI["1. Presentation Layer — Screens & Reusable Components"]
        SCREEN["Screens (useState / useEffect / RefreshControl)\ndashboard.jsx · emergency.jsx · profile.jsx"]
        ICE_UI["IceContactsManager.jsx\nFull CRUD (Add / Edit / Delete / Primary)"]
        HISTORY["IncidentHistoryCard.jsx\nuseSelector + Search + Edit + Photo Modal + Maps"]
        BADGE["SupabaseStatusBadge.jsx\nLive DB connection & latency probe"]
        HW["Hardware Cards\nLocationCard (GPS) · EvidenceCard (Camera) · SensorDisplay (Impact SOS)"]
    end

    subgraph ACTION["2. Redux Action Dispatch"]
        DISPATCH["dispatch(Action)\nHotlines / ICE Contacts / Emergency Reports / Profile"]
    end

    subgraph SAGA["3. Async Middleware — Redux-Saga (redux/rootSaga.js)"]
        WATCHER["Feature Watchers (all + fork + takeLatest)\nhotlinesSaga · iceContactsSaga · emergencySaga · profileSaga"]
        WORKER["Saga Workers\nyield call(serviceFn, payload) -> yield put(Success / Failure)"]
    end

    subgraph SERVICE["4. Service Layer (services/)"]
        SVC_DB["Database Services\nhotlineService · iceContactService · emergencyService · profileService · healthService"]
        SVC_PHOTO["Photo Base64 Encoder\npreparePhotoForSupabase() + camera.js (quality 0.5)"]
        SVC_COMM["Native Linking Service\ncommunication.js (tel: Dialer, sms: Alert, Google Maps)"]
        CLIENT["supabaseClient.js\nEXPO_PUBLIC_SUPABASE_URL & EXPO_PUBLIC_SUPABASE_KEY"]
    end

    subgraph DB["5. Cloud Backend — Supabase PostgreSQL"]
        T_HOTLINES[("hotlines\nSELECT / INSERT / UPDATE / DELETE")]
        T_ICE[("ice_contacts\nSELECT / INSERT / UPDATE / DELETE")]
        T_REPORTS[("emergency_reports\nCRUD + photo_uri + lat/lng")]
        T_PROFILES[("profiles\nSELECT / UPSERT")]
    end

    subgraph REDUX["6. Global State Layer — Redux Toolkit"]
        REDUCER["rootReducer.js\nhotlinesSlice · iceContactsSlice · emergencySlice · profileSlice"]
        STORE["Redux Store (redux/store.js)\nthunk: false, sagaMiddleware"]
        SELECTOR["useSelector()\nAuto-Sync Dashboard SOS & Reactive Re-render"]
    end

    SCREEN --> DISPATCH
    ICE_UI --> DISPATCH
    HISTORY --> DISPATCH
    HW -->|"GPS coords / Photo / High Impact SOS"| SCREEN
    SCREEN -->|"Call / SMS / Maps"| SVC_COMM
    ICE_UI -->|"Call / SMS"| SVC_COMM
    HISTORY -->|"Open Google Maps"| SVC_COMM

    DISPATCH --> WATCHER
    WATCHER --> WORKER
    WORKER -->|"call()"| SVC_DB
    SVC_DB --> SVC_PHOTO
    SVC_PHOTO --> CLIENT
    BADGE --> SVC_DB

    CLIENT --> T_HOTLINES
    CLIENT --> T_ICE
    CLIENT --> T_REPORTS
    CLIENT --> T_PROFILES

    T_HOTLINES -.->|"JSON / Error"| WORKER
    T_ICE -.->|"JSON / Error"| WORKER
    T_REPORTS -.->|"JSON / Error"| WORKER
    T_PROFILES -.->|"JSON / Error"| WORKER

    WORKER -->|"put()"| REDUCER
    REDUCER --> STORE
    STORE --> SELECTOR
    SELECTOR --> SCREEN
    SELECTOR --> ICE_UI
    SELECTOR --> HISTORY
```

---

## 2. Presentation Slides & Printable Landscape Documents

* **4K Presentation PNGs:** `docs/flowchart-1-user-process.png`, `docs/flowchart-2-architecture.png`
* **Printable Landscape Word (`.docx`):** `docs/IT313-Group6-Flowchart-Landscape.docx`
* **Printable Landscape PDF (`.pdf`):** `docs/IT313-Group6-Flowchart-Landscape.pdf`
