# Telemetry Test Project

Demo app for testing the session replay telemetry SDK. Records user interactions (clicks, typing, scrolling, errors) and sends them to a backend ingest endpoint for replay.

## Pages

- `/` — Home with links to both demos
- `/test-telemetry` — Simple SDK test (click counter, form inputs, privacy blocker)
- `/customer-demo` — Full e-commerce journey with intentional bugs (runtime crash, UI flicker, frozen UI)

## Setup

```bash
npm install
cp .env.example .env.local
# Edit .env.local to set NEXT_PUBLIC_TELEMETRY_ENDPOINT to your backend URL
npm run dev
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_TELEMETRY_ENDPOINT` | Backend ingest URL (e.g. `https://your-app.com/api/rest`) |

## How It Works

The `TelemetryProvider` in the root layout initializes the rrweb session recorder on page load. All DOM mutations, clicks, and errors are batched and sent to `{endpoint}/telemetry.ingestEvents` via POST. The backend stores these events and you can replay them in the admin replay viewer.

## CORS

Make sure the backend's ingest endpoint allows requests from this demo app's origin.
