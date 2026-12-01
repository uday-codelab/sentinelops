import React, { useState } from 'react';
import { X, Copy, Check, Terminal, ShieldCheck } from 'lucide-react';

interface ConnectServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ConnectServiceModal: React.FC<ConnectServiceModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const CODE_SNIPPET = `# 1. Install Prometheus Client: pip install prometheus-client fastapi
from fastapi import FastAPI, Request
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST
from starlette.responses import Response
import time

app = FastAPI(title="PaymentMicroservice")

# Standard Prometheus RED Metric Collectors
REQUEST_COUNT = Counter('http_requests_total', 'Total HTTP requests', ['service', 'method', 'status'])
REQUEST_DURATION = Histogram('http_request_duration_seconds', 'HTTP request duration', ['service'])

@app.middleware("http")
async def sentinelops_telemetry_middleware(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    duration = time.time() - start_time
    
    # Ingest metrics for Prometheus & SentinelOps engine
    REQUEST_COUNT.labels(service="payment_service", method=request.method, status=response.status_code).inc()
    REQUEST_DURATION.labels(service="payment_service").observe(duration)
    return response

@app.get("/metrics")
def prometheus_metrics():
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)
`;

  const handleCopy = () => {
    navigator.clipboard.writeText(CODE_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl rounded-md border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#111113] shadow-2xl p-5 text-slate-900 dark:text-zinc-100">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-slate-500 dark:text-zinc-400" />
            <h3 className="font-mono font-semibold text-xs tracking-tight text-slate-900 dark:text-zinc-100 uppercase">
              CONNECT MICROSERVICE (PROMETHEUS MIDDLEWARE)
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:text-zinc-500 dark:hover:text-zinc-200 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Snippet Area */}
        <div className="py-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
              fastapi_middleware.py
            </span>
            <button
              onClick={handleCopy}
              className="inline-flex items-center px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 dark:border-zinc-700 text-[10px] font-mono transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 mr-1 text-emerald-600 dark:text-emerald-400" />
                  COPIED
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 mr-1 text-slate-500 dark:text-zinc-400" />
                  COPY SNIPPET
                </>
              )}
            </button>
          </div>

          <div className="rounded border border-slate-200 dark:border-zinc-800 bg-[#09090b] p-3 overflow-x-auto max-h-64">
            <pre className="font-mono text-[11px] text-zinc-300 leading-relaxed">
              <code>{CODE_SNIPPET}</code>
            </pre>
          </div>

          <div className="p-2.5 rounded bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-start space-x-2 text-xs text-slate-600 dark:text-zinc-400 font-mono">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
            <div className="text-[10px]">
              <strong className="text-slate-900 dark:text-zinc-200">Zero-Config Discovery: </strong>
              Prometheus scrapes your exposed <code className="text-slate-800 dark:text-zinc-300">/metrics</code> endpoint every 15 seconds. SentinelOps will automatically start tracking slope β and false-positive suppression without backend restarts.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 flex justify-end">
          <button
            onClick={onClose}
            className="h-7 px-3 rounded bg-slate-200 hover:bg-slate-300 text-slate-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-200 text-xs font-mono font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
