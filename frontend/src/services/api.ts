import { 
  SystemStatusResponse, 
  MetricsResponse, 
  AnomaliesResponse, 
  FaultMode, 
  ServiceName,
  OpsConfig,
  WebhookTestResult
} from '../types/sentinel';

const BASE_URL = import.meta.env.VITE_API_URL || '';

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });
  if (!res.ok) {
    const errorText = await res.text().catch(() => '');
    throw new Error(`API Error [${res.status}] ${res.statusText}: ${errorText}`);
  }
  return res.json();
}

export const api = {
  // Live Cluster Status with safe fallback
  getSystemStatus: async (): Promise<SystemStatusResponse | null> => {
    try {
      return await fetchJson<SystemStatusResponse>('/api/system/status');
    } catch (err) {
      console.warn('System status poll warning:', err);
      return null;
    }
  },

  // Historical RED Metrics with safe fallback
  getMetrics: async (service?: string, minutes: number = 15): Promise<MetricsResponse> => {
    try {
      const params = new URLSearchParams({ minutes: minutes.toString() });
      if (service && service !== 'all') {
        params.append('service', service);
      }
      return await fetchJson<MetricsResponse>(`/api/metrics?${params.toString()}`);
    } catch {
      return { service: service || 'all', minutes, count: 0, data: [] };
    }
  },

  // Incident & Anomaly Stream with safe fallback
  getAnomalies: async (limit: number = 50): Promise<AnomaliesResponse> => {
    try {
      return await fetchJson<AnomaliesResponse>(`/api/anomalies?limit=${limit}`);
    } catch {
      return { count: 0, anomalies: [] };
    }
  },

  // Benchmark Scenario Controls
  triggerScenario: (scenario: 'flash_crowd' | 'memory_leak' | 'gateway_timeout' | 'cascade_failure' | 'reset') =>
    fetchJson<{ status: string; scenario?: string; message?: string }>(`/api/scenarios/${scenario}`, {
      method: 'POST',
    }),

  // Surgical Fault Injection
  injectFault: (service: ServiceName, mode: FaultMode) =>
    fetchJson<{ service: string; fault_mode: string; status: string }>(`/api/fault/${service}/${mode}`, {
      method: 'POST',
    }),

  // Background Load Traffic Generator
  toggleTraffic: () =>
    fetchJson<{ active: boolean; message: string }>('/api/traffic/toggle', {
      method: 'POST',
    }),

  // Model Retraining
  retrainModel: () =>
    fetchJson<{ status: string; message: string }>('/api/models/train', {
      method: 'POST',
    }),

  // Closed-Loop Auto-Heal & Ops Configuration with safe default fallbacks
  getOpsConfig: async (): Promise<OpsConfig> => {
    try {
      return await fetchJson<OpsConfig>('/api/ops/config');
    } catch {
      return {
        auto_heal_enabled: false,
        auto_heal_ttb_threshold: 90,
        webhook_enabled: false,
        webhook_url: '',
        remediation_history: [],
      };
    }
  },

  updateOpsConfig: async (config: Partial<OpsConfig>): Promise<OpsConfig> => {
    try {
      return await fetchJson<OpsConfig>('/api/ops/config', {
        method: 'POST',
        body: JSON.stringify(config),
      });
    } catch {
      return {
        auto_heal_enabled: config.auto_heal_enabled ?? false,
        auto_heal_ttb_threshold: config.auto_heal_ttb_threshold ?? 90,
        webhook_enabled: config.webhook_enabled ?? false,
        webhook_url: config.webhook_url ?? '',
        remediation_history: [],
      };
    }
  },

  testWebhook: (webhook_url?: string) =>
    fetchJson<WebhookTestResult>('/api/ops/webhook/test', {
      method: 'POST',
      body: JSON.stringify({ webhook_url }),
    }),
};
