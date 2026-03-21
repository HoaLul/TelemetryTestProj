/**
 * Telemetry SDK - Session replay recorder
 *
 * Usage (Vanilla JS / any framework):
 *   import { Telemetry } from "@/lib/telemetry";
 *   Telemetry.init({ endpoint: "https://your-api.com/api/rest" });
 *
 * Usage (React):
 *   import { TelemetryProvider } from "@/lib/telemetry/react";
 *   <TelemetryProvider endpoint="https://your-api.com/api/rest"> ... </TelemetryProvider>
 */

import * as rrweb from "rrweb";

export interface TelemetryConfig {
  /** The ingest base URL, e.g. "https://your-api.com/api/rest" */
  endpoint: string;
  /** Mask all user inputs for privacy. Default: true */
  maskAllInputs?: boolean;
  /** CSS selector for elements to block from recording. Default: "[data-telemetry-block]" */
  blockSelector?: string;
  /** Max events per batch. Default: 50 */
  batchSize?: number;
  /** Flush interval in ms. Default: 5000 */
  flushIntervalMs?: number;
  /** Sample rate 0-1 for sessions to record. Default: 1.0 */
  sampleRate?: number;
  /** Max size of buffer before throwing away events if offline. Default: 1000 */
  maxBufferSize?: number;
}

interface TelemetryEvent {
  type: string;
  timestamp: Date;
  payload: Record<string, unknown>;
  sequence: number;
}

export class TelemetryClient {
  private _stopFn: (() => void) | null = null;
  private _flushTimer: ReturnType<typeof setInterval> | null = null;
  private _sessionId: string | null = null;
  private _buffer: TelemetryEvent[] = [];
  private _sequence = 0;
  private _isFlushing = false;
  private _config: Required<TelemetryConfig> | null = null;
  private _consecutiveErrors = 0;

  private generateSessionId(): string {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
    });
  }

  private async _flush(): Promise<void> {
    if (this._isFlushing || this._buffer.length === 0 || !this._config || !this._sessionId) return;
    this._isFlushing = true;

    if (this._consecutiveErrors > 5) {
      console.warn(`[Telemetry] Dropping ${this._buffer.length} events after ${this._consecutiveErrors} consecutive errors`);
      this._buffer = [];
      this._consecutiveErrors = 0;
      this._isFlushing = false;
      return;
    }

    const maxBatch = this._config.batchSize * 2;
    const batch = this._buffer.splice(0, Math.min(this._buffer.length, maxBatch));

    try {
      const body = JSON.stringify({
        "0": {
          json: {
            sessionId: this._sessionId,
            events: batch.map((e) => ({
              ...e,
              timestamp: e.timestamp.toISOString(),
            })),
          },
        },
      });

      const res = await fetch(`${this._config.endpoint}/telemetry.ingestEvents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });

      if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);

      this._consecutiveErrors = 0;
    } catch (err) {
      this._consecutiveErrors++;
      console.warn(`[Telemetry] Flush failed (attempt #${this._consecutiveErrors}):`, err);
      if (this._buffer.length + batch.length <= this._config.maxBufferSize) {
        this._buffer.unshift(...batch);
      }
    } finally {
      this._isFlushing = false;
    }
  }

  public init(config: TelemetryConfig): void {
    if (this._stopFn) {
      console.warn("[Telemetry] Already initialized. Call Telemetry.stop() first.");
      return;
    }

    const sampleRate = config.sampleRate ?? 1.0;
    if (Math.random() > sampleRate) return;

    this._config = {
      endpoint: config.endpoint,
      maskAllInputs: config.maskAllInputs ?? true,
      blockSelector: config.blockSelector ?? "[data-telemetry-block]",
      batchSize: config.batchSize ?? 50,
      flushIntervalMs: config.flushIntervalMs ?? 5000,
      sampleRate,
      maxBufferSize: config.maxBufferSize ?? 1000,
    };

    this._sessionId = this.generateSessionId();
    this._buffer = [];
    this._sequence = 0;
    this._consecutiveErrors = 0;

    const startRecording = () => {
      setTimeout(() => this._startRecording(), 500);
    };

    if (typeof document !== "undefined" && document.readyState === "complete") {
      startRecording();
    } else if (typeof window !== "undefined") {
      window.addEventListener("load", startRecording, { once: true });
    }
  }

  private _startRecording(): void {
    if (this._stopFn || !this._config) return;

    const stop = rrweb.record({
      emit: (event) => {
        if (this._config && this._buffer.length >= this._config.maxBufferSize) return;

        this._buffer.push({
          type: "rrweb",
          timestamp: new Date(event.timestamp),
          payload: event as unknown as Record<string, unknown>,
          sequence: this._sequence++,
        });

        const isFullSnapshot = (event as any).type === 2;
        if (isFullSnapshot || (this._config && this._buffer.length >= this._config.batchSize)) {
          void this._flush();
        }
      },
      maskAllInputs: this._config.maskAllInputs,
      blockSelector: this._config.blockSelector,
      inlineStylesheet: true,
      collectFonts: true,
      inlineImages: true,
    });

    this._stopFn = stop ?? null;
    this._flushTimer = setInterval(() => void this._flush(), this._config.flushIntervalMs);
  }

  public stop(): void {
    this._stopFn?.();
    this._stopFn = null;
    if (this._flushTimer) {
      clearInterval(this._flushTimer);
      this._flushTimer = null;
    }
    void this._flush();
  }

  public setUser(user: { id?: string; email?: string; username?: string; [key: string]: unknown }): void {
    if (this._sessionId && this._config && this._buffer.length < this._config.maxBufferSize) {
      this._buffer.push({
        type: "user.identify",
        timestamp: new Date(),
        payload: user as Record<string, unknown>,
        sequence: this._sequence++,
      });
    }
  }

  public logError(errorMsg: string, details?: Record<string, unknown>): void {
    if (!this._stopFn || !this._sessionId) return;
    rrweb.addCustomEvent("system_error", { message: errorMsg, ...details });
  }

  public getSessionId(): string | null {
    return this._sessionId;
  }
}

export const Telemetry = new TelemetryClient();
export default Telemetry;
