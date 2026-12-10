# Final PIT System Architecture & Data Flow

**Project:** Community Emergency Response Assistant (`IT313-Group6-Emergency-Response`)  
**Stack:** React Native (Expo Router) · Redux Toolkit · Redux-Saga · Supabase PostgreSQL · Expo EAS Build (APK)

---

## End-to-End Architecture Flowchart

```mermaid
flowchart TD
    subgraph UI["1. Presentation Layer — React Native Screens & Reusable Components"]
        SCREEN["React Native Screen<br/>(useState / useEffect)<br/>app/dashboard.jsx · app/emergency.jsx · app/profile.jsx"]
        BADGE["SupabaseStatusBadge.jsx<br/>(useState / useEffect mount & tap probe)"]
        HISTORY["IncidentHistoryCard.jsx<br/>(useSelector + status filter useState)"]
    end

    subgraph ACTION["2. Action Dispatch"]
        DISPATCH["dispatch(Action)<br/>e.g. fetchHotlines / submitReport / saveProfile"]
    end

    subgraph SAGA["3. Async Middleware — Redux-Saga (redux/rootSaga.js)"]
        WATCHER["Redux-Saga Watcher<br/>(takeLatest / fork)<br/>hotlinesSaga · emergencySaga · profileSaga"]
        WORKER["Saga Worker<br/>call(serviceFn, payload)"]
    end

    subgraph SERVICE["4. Service Layer (services/)"]
        HOTLINE_SVC["hotlineService.js"]
        EMERGENCY_SVC["emergencyService.js"]
        PROFILE_SVC["profileService.js"]
        HEALTH_SVC["healthService.js<br/>checkSupabaseConnection()"]
        CLIENT["supabaseClient.js<br/>(EXPO_PUBLIC_SUPABASE_URL & KEY)"]
    end

    subgraph DB["5. Cloud Database — Supabase PostgreSQL"]
        T_HOTLINES[("hotlines")]
        T_REPORTS[("emergency_reports")]
        T_PROFILES[("profiles")]
    end

    subgraph REDUX["6. Global State Layer — Redux Toolkit"]
        PUT["put(Success / Failure)<br/>Action Dispatched from Saga"]
        REDUCER["Redux Reducer (Slices)<br/>rootReducer.js<br/>hotlinesSlice · emergencySlice · profileSlice"]
        STORE["Redux Store<br/>(redux/store.js — sagaMiddleware)"]
        SELECTOR["useSelector(state => ...)<br/>Reactive UI Re-render"]
    end

    %% Primary Redux-Saga Unidirectional Data Flow
    SCREEN -->|"User interaction or mount"| DISPATCH
    HISTORY -->|"onRefresh / onResolve / onDelete"| DISPATCH
    DISPATCH --> WATCHER
    WATCHER --> WORKER

    WORKER -->|"call()"| HOTLINE_SVC
    WORKER -->|"call()"| EMERGENCY_SVC
    WORKER -->|"call()"| PROFILE_SVC

    HOTLINE_SVC --> CLIENT
    EMERGENCY_SVC --> CLIENT
    PROFILE_SVC --> CLIENT

    %% Lightweight Health Check Path
    BADGE -->|"Direct async probe"| HEALTH_SVC
    HEALTH_SVC --> CLIENT

    %% Database Queries
    CLIENT -->|"SELECT / INSERT / UPDATE / DELETE"| T_HOTLINES
    CLIENT -->|"SELECT / INSERT / UPDATE / DELETE"| T_REPORTS
    CLIENT -->|"SELECT / UPSERT"| T_PROFILES

    %% Response Back Through Saga -> Reducer -> Store -> UI
    T_HOTLINES -.->|"JSON Response / Error"| WORKER
    T_REPORTS -.->|"JSON Response / Error"| WORKER
    T_PROFILES -.->|"JSON Response / Error"| WORKER
    T_HOTLINES -.->|"Latency (ms) / Status"| BADGE

    WORKER --> PUT
    PUT --> REDUCER
    REDUCER -->|"Immutable State Update"| STORE
    STORE --> SELECTOR
    SELECTOR -->|"Re-render with synced state"| SCREEN
    SELECTOR -->|"Re-render reports, loading, error"| HISTORY
```

---

## Step-by-Step Defense Explanation

1. **React Native Screen (`useState` / `useEffect`)**:  
   Screens (`app/dashboard.jsx`, `app/emergency.jsx`, `app/profile.jsx`) and reusable UI cards (`components/IncidentHistoryCard.jsx`, `components/SupabaseStatusBadge.jsx`) manage local presentation state (such as active filters, form inputs, and connection latency) with `useState` and trigger initial data loads on mount via `useEffect`.

2. **`dispatch(Action)`**:  
   When the user triggers an SOS broadcast, resolves/deletes an incident, filters/refreshes hotlines, or saves their ICE profile, the screen dispatches a plain Redux action instead of calling Supabase directly inside the component.

3. **Redux-Saga (`takeLatest` / `call`)**:  
   `redux/store.js` disables Redux Thunk and routes all asynchronous side effects through `redux/rootSaga.js`. Feature watchers (`hotlinesSaga`, `emergencySaga`, `profileSaga`) listen with `takeLatest` (preventing duplicate concurrent requests) and invoke service functions declaratively using `call(...)`.

4. **Service Layer (`services/`)**:  
   All database operations are isolated in dedicated modules (`hotlineService`, `emergencyService`, `profileService`, `healthService`) sharing the single configured client in `services/supabaseClient.js` (loaded from `.env.local` via `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY`).

5. **Supabase PostgreSQL (`hotlines`, `emergency_reports`, `profiles`)**:  
   Supabase executes the CRUD queries against the cloud PostgreSQL tables and returns structured data or error responses over HTTPS.

6. **`put(Success / Failure)` → Redux Reducer (Slices) → Redux Store**:  
   The Saga worker dispatches either a success or failure action using `put(...)`. `redux/rootReducer.js` delegates the action to the matching Redux Toolkit slice (`hotlinesSlice`, `emergencySlice`, or `profileSlice`), which updates the central `Redux Store` immutably.

7. **`useSelector` UI Re-render**:  
   Subscribed components (`useSelector((state) => state.emergency)`, etc.) automatically re-render with updated records, loading indicators, or error banners—completing a predictable unidirectional data flow.

---

## Android APK Packaging (`eas.json`)

The project is configured for standalone Android APK builds through Expo Application Services (`eas.json`):

| Profile | Distribution | Android Build Type | Command |
| :--- | :--- | :--- | :--- |
| `preview` | `internal` | `apk` | `eas build --platform android --profile preview` |
| `production` | store / release | `apk` | `eas build --platform android --profile production` |
