export type FaultMode = 
  | 'normal' 
  | 'memory_leak' 
  | 'cpu_spike' 
  | 'high_latency' 
  | 'gateway_timeout' 
  | 'cascade_failure';

export type ServiceName = 'user_service' | 'order_service' | 'payment_service';

export interface ServiceMetrics {
  status: 'online' | 'offline';
  fault_mode: FaultMode;
  cpu: number;
  memory: number;
  latency_ms: number;
  error_rate: number;
  rps: number;
  trend_slope: number;
  load_ratio: number;
  ttb_seconds: number;
  precursor_alert: boolean;
  is_burst_suppressed: boolean;
  static_alert: boolean;
  iso_forest_alert: boolean;
  sentinel_alert: boolean;
  severity: 'NORMAL' | 'WARNING' | 'CRITICAL';
}

export interface ActivePrecursor {
  service: string;
  ttb_seconds: number;
  trend_slope: number;
  memory_percent: number;
}

export interface SentinelMatrix {
  static_rule: Record<string, 'OK' | 'CRITICAL'>;
  isolation_forest: Record<string, 'OK' | 'ANOMALY'>;
  sentinel_precursor: Record<string, 'OK' | 'PRECURSOR_ALERT' | 'BURST_SUPPRESSED' | 'CRITICAL'>;
}

export interface SystemStatusResponse {
  services: Record<string, ServiceMetrics>;
  traffic_active: boolean;
  sentinel_matrix: SentinelMatrix;
  precursor_active: boolean;
  active_precursor: ActivePrecursor | null;
  burst_suppressed_active: boolean;
  auto_heal_active?: boolean;
}

export interface TimeSeriesPoint {
  time: string;
  service_name: string;
  cpu_percent: number;
  memory_percent: number;
  requests_total: number;
  error_rate: number;
  latency_seconds: number;
}

export interface MetricsResponse {
  service: string;
  minutes: number;
  count: number;
  data: TimeSeriesPoint[];
}

export interface AnomalyDetails {
  cpu_percent?: number;
  memory_percent?: number;
  error_rate?: number;
  latency_seconds?: number;
  requests_total?: number;
  raw_score?: number;
  precursor_flag?: boolean;
  ttb_seconds?: number;
  trend_slope?: number;
  load_ratio?: number;
  burst_suppressed?: boolean;
  static_alert?: boolean;
  iso_forest_alert?: boolean;
  sentinel_alert?: boolean;
  model_attribution?: string;
  [key: string]: any;
}

export interface AnomalyEvent {
  id: number;
  time: string;
  service_name: string;
  model_name: 'sentinel_precursor' | 'sentinel_hybrid' | 'isolation_forest' | 'static_rule' | string;
  anomaly_score: number;
  is_anomaly: boolean;
  severity: 'CRITICAL' | 'WARNING' | 'NORMAL';
  details: AnomalyDetails;
}

export interface AnomaliesResponse {
  count: number;
  anomalies: AnomalyEvent[];
}

export interface RemediationEntry {
  id: number;
  timestamp: string;
  service: string;
  trigger_reason: string;
  ttb_saved_seconds: number;
  action_taken: string;
  status: 'SUCCESS' | 'FAILED' | string;
}

export interface OpsConfig {
  auto_heal_enabled: boolean;
  auto_heal_ttb_threshold: number;
  webhook_enabled: boolean;
  webhook_url: string;
  remediation_history: RemediationEntry[];
}

export interface WebhookTestResult {
  success: boolean;
  status_code: number;
  message: string;
}

export type NavView = 'overview' | 'detector_lab' | 'incidents' | 'integrations';
