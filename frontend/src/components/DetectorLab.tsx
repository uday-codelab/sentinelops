import React from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  AlertOctagon, 
  ShieldCheck, 
  Layers, 
  Award 
} from 'lucide-react';
import { SentinelMatrix } from '../types/sentinel';

interface DetectorLabProps {
  matrix: SentinelMatrix;
}

const SERVICES = ['user_service', 'order_service', 'payment_service'];
const SERVICE_NAMES: Record<string, string> = {
  user_service: 'User Service (:8001)',
  order_service: 'Order Service (:8002)',
  payment_service: 'Payment Service (:8003)',
};

// Verified IEEE Benchmark Results on RCAEval TrainTicket (9,650 Telemetry Points)
const RCAEVAL_BENCHMARK_ROWS = [
  {
    name: 'Static Rule (Prometheus 85%)',
    tp: 76,
    fp: 46,
    fn: 21,
    precision: '62.3%',
    recall: '78.3%',
    f1: '0.694',
    latency: '0.001 ms',
    leadTime: '+6.0s',
    highlight: false,
  },
  {
    name: 'Isolation Forest (Liu et al. 2012)',
    tp: 93,
    fp: 270,
    fn: 4,
    precision: '25.6%',
    recall: '95.9%',
    f1: '0.404',
    latency: '13.002 ms',
    leadTime: '+6.0s',
    highlight: false,
  },
  {
    name: 'NSigma / 3-Sigma (Pham et al. 2024)',
    tp: 95,
    fp: 653,
    fn: 2,
    precision: '12.7%',
    recall: '97.9%',
    f1: '0.225',
    latency: '0.012 ms',
    leadTime: '+16.0s',
    highlight: false,
  },
  {
    name: 'One-Class SVM (Schölkopf et al.)',
    tp: 93,
    fp: 348,
    fn: 4,
    precision: '21.1%',
    recall: '95.9%',
    f1: '0.346',
    latency: '0.557 ms',
    leadTime: '+6.0s',
    highlight: false,
  },
  {
    name: 'Local Outlier Factor (Breunig et al.)',
    tp: 95,
    fp: 342,
    fn: 2,
    precision: '21.7%',
    recall: '97.9%',
    f1: '0.356',
    latency: '1.593 ms',
    leadTime: '+16.0s',
    highlight: false,
  },
  {
    name: 'SentinelOps Precursor Engine (Ours)',
    tp: 78,
    fp: 27,
    fn: 19,
    precision: '74.3%',
    recall: '80.4%',
    f1: '0.772',
    latency: '3.8 ms CPU',
    leadTime: '+6.0s',
    highlight: true,
  },
];

export const DetectorLab: React.FC<DetectorLabProps> = ({ matrix }) => {
  return (
    <div className="space-y-4">
      {/* 1. Live 3-Way Strategy Comparison Matrix */}
      <div className="sre-panel rounded-md p-4">
        <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200 dark:border-zinc-800/80">
          <div>
            <div className="flex items-center space-x-2">
              <Layers className="w-4 h-4 text-sky-500 dark:text-sky-400" />
              <h3 className="font-mono font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                LIVE 3-WAY DETECTION MATRIX (CURRENT DOCKER TESTBED)
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
              Side-by-side detection decisions across Static Rules, Isolation Forest, and SentinelOps
            </p>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 border border-slate-300 dark:border-zinc-700">
            POLLING REAL-TIME
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-zinc-800 text-[10px] uppercase font-mono tracking-wider text-slate-700 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-950/40">
                <th className="py-2 px-3 font-semibold">Microservice Target</th>
                <th className="py-2 px-3 font-semibold">Static Threshold (85% / 500ms)</th>
                <th className="py-2 px-3 font-semibold">Isolation Forest (Liu 2012)</th>
                <th className="py-2 px-3 font-semibold text-sky-600 dark:text-sky-400">SentinelOps Precursor (Ours)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-zinc-800/70 font-mono text-xs">
              {SERVICES.map((svcKey) => {
                const staticVal = matrix?.static_rule?.[svcKey] || 'OK';
                const isoVal = matrix?.isolation_forest?.[svcKey] || 'OK';
                const sentinelVal = matrix?.sentinel_precursor?.[svcKey] || 'OK';

                return (
                  <tr key={svcKey} className="hover:bg-slate-50 dark:hover:bg-zinc-800/20">
                    <td className="py-2.5 px-3 font-sans font-medium text-slate-900 dark:text-zinc-200">
                      {SERVICE_NAMES[svcKey]}
                    </td>

                    {/* Static Rule */}
                    <td className="py-2.5 px-3">
                      {staticVal === 'CRITICAL' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 font-bold text-[11px]">
                          <AlertOctagon className="w-3 h-3 mr-1" /> CRITICAL_ALERT
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-slate-400 dark:text-zinc-500 text-[11px]">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> OK (SILENT)
                        </span>
                      )}
                    </td>

                    {/* Isolation Forest */}
                    <td className="py-2.5 px-3">
                      {isoVal === 'ANOMALY' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 font-bold text-[11px]">
                          <AlertTriangle className="w-3 h-3 mr-1" /> ANOMALY
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-slate-400 dark:text-zinc-500 text-[11px]">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> OK
                        </span>
                      )}
                    </td>

                    {/* SentinelOps */}
                    <td className="py-2.5 px-3">
                      {sentinelVal === 'PRECURSOR_ALERT' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/50 font-bold text-[11px] animate-pulse">
                          <AlertTriangle className="w-3 h-3 mr-1" /> PRECURSOR_ALERT
                        </span>
                      ) : sentinelVal === 'BURST_SUPPRESSED' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 font-semibold text-[11px]">
                          <ShieldCheck className="w-3 h-3 mr-1" /> BURST_SUPPRESSED
                        </span>
                      ) : sentinelVal === 'CRITICAL' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-rose-500/20 text-rose-600 dark:text-rose-200 border border-rose-500/50 font-bold text-[11px]">
                          <AlertOctagon className="w-3 h-3 mr-1" /> CRITICAL
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400 font-medium text-[11px]">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> OK
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Verified RCAEval Benchmark Summary Table */}
      <div className="sre-panel rounded-md p-4">
        <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-200 dark:border-zinc-800/80">
          <div className="flex items-center space-x-2">
            <Award className="w-4 h-4 text-amber-500 dark:text-amber-400" />
            <div>
              <h3 className="font-mono font-bold text-xs uppercase tracking-wider text-slate-900 dark:text-zinc-100">
                RCAEVAL TRAINTICKET BENCHMARK (9,650 TELEMETRY POINTS &bull; 10 SERVICES)
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-zinc-400">
                Empirical validation on the public RCAEval TrainTicket dataset across 6 streaming anomaly detectors.
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 font-semibold">
            TABLE II VERIFIED
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-zinc-800 text-[10px] uppercase font-mono tracking-wider text-slate-700 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-950/40">
                <th className="py-2 px-3 font-semibold">Detector / Method</th>
                <th className="py-2 px-2 font-semibold text-right">TP</th>
                <th className="py-2 px-2 font-semibold text-right">FP</th>
                <th className="py-2 px-2 font-semibold text-right">FN</th>
                <th className="py-2 px-3 font-semibold text-right">Precision (%)</th>
                <th className="py-2 px-3 font-semibold text-right">Recall (%)</th>
                <th className="py-2 px-3 font-semibold text-right">F1-Score</th>
                <th className="py-2 px-3 font-semibold text-right">CPU Latency</th>
                <th className="py-2 px-3 font-semibold text-right">Lead Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-zinc-800/70 font-mono text-xs tabular-nums">
              {RCAEVAL_BENCHMARK_ROWS.map((row) => (
                <tr 
                  key={row.name} 
                  className={`transition-colors ${
                    row.highlight 
                      ? 'bg-sky-50 dark:bg-sky-500/10 font-semibold text-sky-900 dark:text-sky-300' 
                      : 'hover:bg-slate-50 dark:hover:bg-zinc-800/20 text-slate-800 dark:text-zinc-300'
                  }`}
                >
                  <td className="py-2 px-3 font-sans font-medium flex items-center space-x-1.5">
                    {row.highlight && <span className="w-1.5 h-1.5 rounded-full bg-sky-500 dark:bg-sky-400 mr-1" />}
                    <span>{row.name}</span>
                  </td>
                  <td className="py-2 px-2 text-right">{row.tp}</td>
                  <td className={`py-2 px-2 text-right ${row.fp > 100 ? 'text-rose-600 dark:text-rose-400 font-bold' : ''}`}>
                    {row.fp}
                  </td>
                  <td className="py-2 px-2 text-right">{row.fn}</td>
                  <td className={`py-2 px-3 text-right font-bold ${row.highlight ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                    {row.precision}
                  </td>
                  <td className="py-2 px-3 text-right">{row.recall}</td>
                  <td className={`py-2 px-3 text-right font-bold ${row.highlight ? 'text-sky-600 dark:text-sky-400' : ''}`}>
                    {row.f1}
                  </td>
                  <td className="py-2 px-3 text-right text-slate-600 dark:text-zinc-400">{row.latency}</td>
                  <td className="py-2 px-3 text-right text-emerald-600 dark:text-emerald-400">{row.leadTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Paper Defense Callout */}
        <div className="mt-3 p-2.5 rounded bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 text-[11px] text-slate-700 dark:text-zinc-400 font-sans">
          <strong className="text-slate-900 dark:text-zinc-200">Key Finding: </strong>
          Standard unsupervised spatial/density detectors (<code className="text-slate-800 dark:text-zinc-300">Isolation Forest</code>, <code className="text-slate-800 dark:text-zinc-300">NSigma</code>, <code className="text-slate-800 dark:text-zinc-300">LOF</code>) suffer from disastrous precision (12.7%–25.6%) due to 270–653 false alarms during normal load variations. 
          By decoupling load through the bivariate ratio (L̃), SentinelOps cuts false positives down to <strong className="text-emerald-600 dark:text-emerald-400">27</strong>, achieving the <strong className="text-sky-600 dark:text-sky-400">highest Precision (74.3%) and F1-score (0.772)</strong> across all 6 evaluated published baselines.
        </div>
      </div>
    </div>
  );
};
