import React, { useState, useEffect } from 'react';
import { 
  Terminal, 
  Copy, 
  Check, 
  MessageSquare, 
  RefreshCw, 
  CheckCircle2,
  Send,
  AlertTriangle,
  History,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { api } from '../services/api';
import { RemediationEntry, WebhookTestResult } from '../types/sentinel';

export const IntegrationsView: React.FC = () => {
  const [copied, setCopied] = useState(false);

  // Ops Engine State
  const [autoHealEnabled, setAutoHealEnabled] = useState(false);
  const [ttbThreshold, setTtbThreshold] = useState<number>(90);
  const [webhookEnabled, setWebhookEnabled] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [remediationHistory, setRemediationHistory] = useState<RemediationEntry[]>([]);
  
  // UI & Feedback State
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [testResult, setTestResult] = useState<WebhookTestResult | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const CODE_SNIPPET = `# SentinelOps Zero-Config Telemetry Middleware
# pip install prometheus-client fastapi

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

  // Fetch current Ops config on load
  const loadConfig = async () => {
    try {
      const cfg = await api.getOpsConfig();
      if (cfg) {
        setAutoHealEnabled(Boolean(cfg.auto_heal_enabled));
        setTtbThreshold(Number(cfg.auto_heal_ttb_threshold) || 90);
        setWebhookEnabled(Boolean(cfg.webhook_enabled));
        setWebhookUrl(cfg.webhook_url || '');
        setRemediationHistory(Array.isArray(cfg.remediation_history) ? cfg.remediation_history : []);
      }
    } catch (err) {
      console.warn('Failed to load ops config, using safe defaults:', err);
    }
  };

  useEffect(() => {
    loadConfig();
    const interval = setInterval(loadConfig, 5000);
    return () => clearInterval(interval);
  }, []);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(CODE_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSavePolicy = async () => {
    setSavingPolicy(true);
    try {
      const updated = await api.updateOpsConfig({
        auto_heal_enabled: autoHealEnabled,
        auto_heal_ttb_threshold: Number(ttbThreshold),
      });
      setAutoHealEnabled(updated.auto_heal_enabled);
      setTtbThreshold(updated.auto_heal_ttb_threshold);
      showFeedback('success', `Remediation Policy saved (Auto-Heal: ${updated.auto_heal_enabled ? 'ON' : 'OFF'}, TTB ≤ ${updated.auto_heal_ttb_threshold}s)`);
    } catch (err: any) {
      showFeedback('error', `Failed to save policy: ${err.message}`);
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleSaveWebhook = async () => {
    setSavingWebhook(true);
    try {
      const updated = await api.updateOpsConfig({
        webhook_enabled: webhookEnabled,
        webhook_url: webhookUrl.trim(),
      });
      setWebhookEnabled(updated.webhook_enabled);
      setWebhookUrl(updated.webhook_url);
      showFeedback('success', `Webhook config saved (${updated.webhook_enabled ? 'Active' : 'Disabled'})`);
    } catch (err: any) {
      showFeedback('error', `Failed to save webhook: ${err.message}`);
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleTestWebhook = async () => {
    if (!webhookUrl.trim()) {
      showFeedback('error', 'Please provide a valid Webhook URL before testing');
      return;
    }
    setTestingWebhook(true);
    setTestResult(null);
    try {
      const res = await api.testWebhook(webhookUrl.trim());
      setTestResult(res);
      if (res.success) {
        showFeedback('success', `Delivered test notification (HTTP ${res.status_code})`);
      } else {
        showFeedback('error', `Delivery failed: ${res.message}`);
      }
    } catch (err: any) {
      setTestResult({ success: false, status_code: 500, message: err.message });
      showFeedback('error', `Network error: ${err.message}`);
    } finally {
      setTestingWebhook(false);
    }
  };

  const safeHistory = Array.isArray(remediationHistory) ? remediationHistory : [];

  return (
    <div className="space-y-4">
      {/* Toast Feedback */}
      {feedbackMsg && (
        <div className={`p-2.5 rounded border text-xs font-mono flex items-center justify-between shadow-sm ${
          feedbackMsg.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
            : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300'
        }`}>
          <div className="flex items-center space-x-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
        </div>
      )}

      {/* 1. FastAPI SDK Middleware Snippet */}
      <div className="sre-panel rounded-md p-4">
        <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200 dark:border-zinc-800/80">
          <div className="flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-sky-500 dark:text-sky-400" />
            <div>
              <h3 className="font-mono font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                DROP-IN FASTAPI SDK TELEMETRY MIDDLEWARE
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Auto-discoverable RED metrics exposed on /metrics for Prometheus scraping
              </p>
            </div>
          </div>

          <button
            onClick={handleCopy}
            className="inline-flex items-center px-2.5 py-1 rounded bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 border border-slate-300 dark:border-zinc-700 text-[11px] font-mono transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 mr-1.5 text-emerald-600 dark:text-emerald-400" />
                COPIED
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 mr-1.5 text-slate-500 dark:text-zinc-400" />
                COPY SNIPPET
              </>
            )}
          </button>
        </div>

        <div className="rounded border border-slate-200 dark:border-zinc-800 bg-[#09090b] p-3 overflow-x-auto">
          <pre className="font-mono text-xs text-zinc-300 leading-relaxed">
            <code>{CODE_SNIPPET}</code>
          </pre>
        </div>
      </div>

      {/* 2. Interactive Closed-Loop Configuration Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Autonomous Remediation Policy Card */}
        <div className="sre-panel rounded-md p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-zinc-800/80">
              <div className="flex items-center space-x-2">
                <RefreshCw className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                <h4 className="font-mono font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                  AUTONOMOUS REMEDIATION POLICY
                </h4>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                autoHealEnabled
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  : 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border border-slate-300 dark:border-zinc-700'
              }`}>
                {autoHealEnabled ? 'AUTO-HEAL ACTIVE' : 'DISABLED (BENCHMARK)'}
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-zinc-400">
              Automatically mitigate progressive memory leaks before SLA breach by triggering microservice recovery and clearing drift slope.
            </p>

            <div className="space-y-3 font-mono text-xs">
              {/* Enable Toggle Switch */}
              <div className="flex items-center justify-between p-2 rounded bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-zinc-100 block">Auto-Heal Engine</span>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400">Default False for deterministic benchmark trials</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoHealEnabled(!autoHealEnabled)}
                  className={`w-10 h-5.5 rounded-full transition-colors relative cursor-pointer ${
                    autoHealEnabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-zinc-700'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full bg-white absolute top-0.75 transition-transform ${
                    autoHealEnabled ? 'left-5.5' : 'left-0.75'
                  }`} />
                </button>
              </div>

              {/* TTB Threshold Slider / Presets */}
              <div className="p-2.5 rounded bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700 dark:text-zinc-300 text-xs font-semibold">
                    TTB Trigger Threshold
                  </span>
                  <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                    ≤ {ttbThreshold}s lead
                  </span>
                </div>

                <input
                  type="range"
                  min="30"
                  max="240"
                  step="15"
                  value={ttbThreshold}
                  onChange={(e) => setTtbThreshold(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />

                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-zinc-400">
                  <span>30s (Aggressive)</span>
                  <div className="flex space-x-1">
                    {[60, 90, 120, 180].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setTtbThreshold(val)}
                        className={`px-1.5 py-0.5 rounded border text-[9px] ${
                          ttbThreshold === val
                            ? 'bg-emerald-500 text-white border-emerald-600 font-bold'
                            : 'bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-300 dark:border-zinc-700 hover:text-slate-900'
                        }`}
                      >
                        {val}s
                      </button>
                    ))}
                  </div>
                  <span>240s (Conservative)</span>
                </div>
              </div>

              {/* Target Policy Details */}
              <div className="p-2.5 rounded bg-slate-100 dark:bg-zinc-900/90 border border-slate-200 dark:border-zinc-800 text-[11px] text-slate-600 dark:text-zinc-400 space-y-1">
                <div className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center">
                  <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                  Target: Container Pod Recycle (/fault/normal)
                </div>
                <div>Trigger Condition: <code className="text-slate-800 dark:text-zinc-300 font-semibold">β &gt; 0.35% AND TTB ≤ {ttbThreshold}s</code></div>
                <div>Cooldown Policy: 60s per-service prevention loop</div>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={handleSavePolicy}
              disabled={savingPolicy}
              className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-semibold transition-colors flex items-center space-x-1 shadow-xs cursor-pointer"
            >
              {savingPolicy ? <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1" /> : <Check className="w-3.5 h-3.5 mr-1" />}
              <span>Save Remediation Policy</span>
            </button>
          </div>
        </div>

        {/* Real-Time Alert Webhooks Card */}
        <div className="sre-panel rounded-md p-4 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-zinc-800/80">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-4 h-4 text-sky-500 dark:text-sky-400" />
                <h4 className="font-mono font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                  REAL-TIME ALERT WEBHOOKS (DISCORD / SLACK)
                </h4>
              </div>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                webhookEnabled
                  ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30'
                  : 'bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400 border border-slate-300 dark:border-zinc-700'
              }`}>
                {webhookEnabled ? 'ALERTS ACTIVE' : 'MUTED'}
              </span>
            </div>

            <p className="text-xs text-slate-600 dark:text-zinc-400">
              Dispatch rich proactive notifications 30 seconds before catastrophic breach. Automatically adapts formatting for Discord Embeds or Slack.
            </p>

            <div className="space-y-3 font-mono text-xs">
              {/* Webhook Enable Toggle */}
              <div className="flex items-center justify-between p-2 rounded bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-zinc-100 block">Dispatch Live Webhooks</span>
                  <span className="text-[10px] text-slate-500 dark:text-zinc-400">Sends Precursor Warnings &amp; Auto-Healed confirmations</span>
                </div>
                <button
                  type="button"
                  onClick={() => setWebhookEnabled(!webhookEnabled)}
                  className={`w-10 h-5.5 rounded-full transition-colors relative cursor-pointer ${
                    webhookEnabled ? 'bg-sky-500' : 'bg-slate-300 dark:bg-zinc-700'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full bg-white absolute top-0.75 transition-transform ${
                    webhookEnabled ? 'left-5.5' : 'left-0.75'
                  }`} />
                </button>
              </div>

              {/* URL Input */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-600 dark:text-zinc-400 block font-semibold">
                  WEBHOOK URL (DISCORD OR SLACK)
                </label>
                <input
                  type="url"
                  placeholder="https://discord.com/api/webhooks/... or https://hooks.slack.com/..."
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 text-xs font-mono focus:outline-hidden focus:border-sky-500"
                />
                <span className="text-[9px] text-slate-500 dark:text-zinc-500 block">
                  Autodetects Discord embeds (colored banners) vs Slack payload format.
                </span>
              </div>

              {/* Test Alert Delivery Status Badge */}
              {testResult && (
                <div className={`p-2 rounded text-[11px] font-mono border flex items-center justify-between ${
                  testResult.success
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                }`}>
                  <span className="flex items-center">
                    {testResult.success ? (
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-emerald-500" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 mr-1.5 text-rose-500" />
                    )}
                    {testResult.message}
                  </span>
                  <span className="text-[10px] font-bold">HTTP {testResult.status_code}</span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <button
              onClick={handleTestWebhook}
              disabled={testingWebhook || !webhookUrl.trim()}
              className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-750 text-slate-800 dark:text-zinc-200 font-mono text-xs font-medium transition-colors flex items-center space-x-1 cursor-pointer disabled:opacity-50"
            >
              {testingWebhook ? <RefreshCw className="w-3 h-3 animate-spin mr-1" /> : <Send className="w-3 h-3 mr-1 text-sky-500" />}
              <span>Send Test Alert</span>
            </button>

            <button
              onClick={handleSaveWebhook}
              disabled={savingWebhook}
              className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-mono text-xs font-semibold transition-colors flex items-center space-x-1 shadow-xs cursor-pointer"
            >
              {savingWebhook ? <RefreshCw className="w-3.5 h-3.5 animate-spin mr-1" /> : <Check className="w-3.5 h-3.5 mr-1" />}
              <span>Save Webhook</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Live Autonomous Mitigation Ledger */}
      <div className="sre-panel rounded-md p-4">
        <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200 dark:border-zinc-800/80">
          <div className="flex items-center space-x-2">
            <History className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
            <div>
              <h3 className="font-mono font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                AUTONOMOUS MITIGATION LEDGER (CLOSED-LOOP ACTIONS)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Audit trail of automated microservice recycles executed prior to SLA violation
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-300 dark:border-zinc-700 font-semibold">
            {safeHistory.length} ACTIONS LOGGED
          </span>
        </div>

        <div className="overflow-x-auto">
          {safeHistory.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono text-slate-500 dark:text-zinc-400 space-y-1">
              <div className="flex items-center justify-center space-x-1.5">
                <Zap className="w-4 h-4 text-amber-500" />
                <span className="font-semibold text-slate-800 dark:text-zinc-200">No autonomous mitigations executed yet.</span>
              </div>
              <div>Enable <strong className="text-emerald-600 dark:text-emerald-400">Auto-Heal</strong> above, then trigger a <strong className="text-amber-500">Memory Leak</strong> in the Chaos Injection Lab to watch real-time closed-loop mitigation.</div>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 text-[10px] uppercase font-mono tracking-wider text-slate-700 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-950/40">
                  <th className="py-2 px-3 font-semibold">Timestamp</th>
                  <th className="py-2 px-3 font-semibold">Target Service</th>
                  <th className="py-2 px-3 font-semibold">Trigger Reason</th>
                  <th className="py-2 px-3 font-semibold text-right">Outage Prevented</th>
                  <th className="py-2 px-3 font-semibold">Action Executed</th>
                  <th className="py-2 px-3 font-semibold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-zinc-800/70 font-mono text-xs">
                {safeHistory.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/20">
                    <td className="py-2 px-3 text-slate-600 dark:text-zinc-400 tabular-nums">
                      {entry.timestamp}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-900 dark:text-zinc-100">
                      {entry.service}
                    </td>
                    <td className="py-2 px-3 text-slate-700 dark:text-zinc-300">
                      {entry.trigger_reason}
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      ~{Number(entry.ttb_saved_seconds ?? 45).toFixed(1)}s lead
                    </td>
                    <td className="py-2 px-3 text-slate-600 dark:text-zinc-400">
                      {entry.action_taken}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        entry.status === 'SUCCESS'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                      }`}>
                        {entry.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
