import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      <main className="max-w-xl text-center space-y-8 px-6">
        <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
          Telemetry Test Project
        </h1>
        <p className="text-muted-foreground text-lg">
          Demo pages for testing the session replay telemetry SDK.
          Every interaction is recorded and sent to the configured backend.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/test-telemetry"
            className="group block p-6 border-2 border-blue-200 rounded-xl hover:border-blue-400 hover:shadow-md transition-all bg-white"
          >
            <h2 className="text-lg font-bold text-blue-600 mb-2">SDK Test Page</h2>
            <p className="text-sm text-muted-foreground">
              Simple test — click counter, form inputs, privacy blocker, stop/flush.
            </p>
          </Link>

          <Link
            href="/customer-demo"
            className="group block p-6 border-2 border-violet-200 rounded-xl hover:border-violet-400 hover:shadow-md transition-all bg-white"
          >
            <h2 className="text-lg font-bold text-violet-600 mb-2">Customer Demo</h2>
            <p className="text-sm text-muted-foreground">
              Full e-commerce journey with intentional bugs — crash, flicker, freeze.
            </p>
          </Link>
        </div>

        <p className="text-xs text-muted-foreground">
          Set <code className="bg-muted px-1.5 py-0.5 rounded text-[11px]">NEXT_PUBLIC_TELEMETRY_ENDPOINT</code> to
          point at your backend&apos;s ingest URL.
        </p>
      </main>
    </div>
  );
}
