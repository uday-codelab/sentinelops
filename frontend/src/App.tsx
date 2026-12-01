import React, { useState, useEffect, useCallback } from 'react';
import { api } from './services/api';
import { 
  SystemStatusResponse, 
  TimeSeriesPoint, 
  AnomalyEvent, 
  FaultMode, 
  ServiceName,
  NavView
} from './types/sentinel';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { TopologyStrip } from './components/TopologyStrip';
import { ServiceMeshOverview } from './components/ServiceMeshOverview';
import { MemoryDriftPredictor } from './components/MemoryDriftPredictor';
import { LoadPhaseChart } from './components/LoadPhaseChart';
import { ChaosDrawer } from './components/ChaosDrawer';
import { DetectorLab } from './components/DetectorLab';
import { IntegrationsView } from './components/IntegrationsView';
import { AuditLog } from './components/AuditLog';
import { ConnectServiceModal } from './components/ConnectServiceModal';

export const App: React.FC = () => {
  // Navigation & Theme State
  const [currentView, setCurrentView] = useState<NavView>('overview');
  const [selectedService, setSelectedService] = useState<ServiceName>('order_service');
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('sentinel_theme');
    return saved !== null ? saved === 'dark' : true;
  });
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isChaosDrawerOpen, setIsChaosDrawerOpen] = useState<boolean>(false);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState<boolean>(false);

  // Telemetry State
  const [status, setStatus] = useState<SystemStatusResponse | null>(null);
  const [metrics, setMetrics] = useState<TimeSeriesPoint[]>([]);
  const [anomalies, setAnomalies] = useState<AnomalyEvent[]>([]);
  const [pollInterval, setPollInterval] = useState<number>(2000);
  const [loading, setLoading] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Apply dark class to document root
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('sentinel_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('sentinel_theme', 'light');
    }
  }, [isDark]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Live Telemetry Poller
  const refreshData = useCallback(async () => {
    try {
      const [statusRes, metricsRes, anomaliesRes] = await Promise.all([
        api.getSystemStatus().catch(() => null),
        api.getMetrics(selectedService, 15).catch(() => ({ data: [] })),
        api.getAnomalies(50).catch(() => ({ anomalies: [] })),
      ]);

      if (statusRes) setStatus(statusRes);
      if (metricsRes?.data) setMetrics(metricsRes.data);
      if (anomaliesRes?.anomalies) setAnomalies(anomaliesRes.anomalies);
    } catch (err) {
      console.error('Failed to poll SentinelOps backend:', err);
    }
  }, [selectedService]);

  useEffect(() => {
    refreshData();
    const timer = setInterval(refreshData, pollInterval);
    return () => clearInterval(timer);
  }, [refreshData, pollInterval]);

  // Chaos Scenario Trigger Handler
  const handleTriggerScenario = async (
    scenario: 'flash_crowd' | 'memory_leak' | 'gateway_timeout' | 'cascade_failure' | 'reset'
  ) => {
    setLoading(true);
    try {
      const res = await api.triggerScenario(scenario);
      showToast(res.message || `Scenario ${scenario.replace('_', ' ')} dispatched`);
      await refreshData();
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Granular Fault Injection Handler
  const handleInjectFault = async (service: ServiceName, mode: FaultMode) => {
    setLoading(true);
    try {
      const res = await api.injectFault(service, mode);
      showToast(`Applied ${res.fault_mode} to ${res.service}`);
      await refreshData();
    } catch (err: any) {
      showToast(`Fault error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Toggle Traffic Handler
  const handleToggleTraffic = async () => {
    setLoading(true);
    try {
      const res = await api.toggleTraffic();
      showToast(res.message);
      await refreshData();
    } catch (err: any) {
      showToast(`Traffic error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Retrain Model Handler
  const handleRetrainModel = async () => {
    setLoading(true);
    try {
      const res = await api.retrainModel();
      showToast(res.message || 'Model calibrated successfully');
    } catch (err: any) {
      showToast(`Retrain error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const selectedMetrics = status?.services?.[selectedService];
  const currentMemory = selectedMetrics?.memory ?? 45.0;
  const trendSlope = selectedMetrics?.trend_slope ?? 0.0;
  const activePrecursor = status?.active_precursor ?? null;

  return (
    <div className="min-h-screen flex text-slate-900 dark:text-zinc-100 transition-colors">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-4 right-4 z-50 px-3 py-1.5 rounded border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl text-xs font-mono text-slate-900 dark:text-zinc-200 flex items-center space-x-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Slim Left Navigation Rail (200px / Collapsible) */}
      <Sidebar
        currentView={currentView}
        onSelectView={setCurrentView}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        incidentCount={anomalies.length}
      />

      {/* Main App Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sleek 48px Top Header */}
        <Navbar
          status={status}
          currentView={currentView}
          pollInterval={pollInterval}
          setPollInterval={setPollInterval}
          isDark={isDark}
          onToggleTheme={() => setIsDark(!isDark)}
          onOpenChaosDrawer={() => setIsChaosDrawerOpen(true)}
          onOpenConnectModal={() => setIsConnectModalOpen(true)}
          autoHealActive={status?.auto_heal_active ?? false}
        />

        {/* View Switcher Content */}
        <main className="flex-1 p-3.5 space-y-3 overflow-y-auto">
          {currentView === 'overview' && (
            <div className="space-y-3">
              {/* Feature A: Interactive Microservice Topology Strip */}
              <TopologyStrip
                services={status?.services || {}}
                selectedService={selectedService}
                onSelectService={setSelectedService}
                isTrafficActive={status?.traffic_active ?? false}
              />

              {/* Feature B & C: Dual Signature Charts (60% Memory Forecast / 40% Bivariate Phase-Space) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                <div className="lg:col-span-7">
                  <MemoryDriftPredictor
                    selectedService={selectedService}
                    activePrecursor={activePrecursor}
                    currentMemory={currentMemory}
                    trendSlope={trendSlope}
                    isDark={isDark}
                  />
                </div>
                <div className="lg:col-span-5">
                  <LoadPhaseChart
                    selectedService={selectedService}
                    metrics={metrics}
                    currentStatus={selectedMetrics}
                    isDark={isDark}
                  />
                </div>
              </div>

              {/* Service Telemetry Matrix */}
              <ServiceMeshOverview
                services={status?.services || {}}
                onInjectFault={handleInjectFault}
                selectedService={selectedService}
                onSelectService={setSelectedService}
                loading={loading}
              />

              {/* Stream Preview */}
              <AuditLog events={anomalies} isFullPage={false} />
            </div>
          )}

          {currentView === 'detector_lab' && (
            <DetectorLab
              matrix={status?.sentinel_matrix || { static_rule: {}, isolation_forest: {}, sentinel_precursor: {} }}
            />
          )}

          {currentView === 'incidents' && (
            <AuditLog events={anomalies} isFullPage={true} />
          )}

          {currentView === 'integrations' && (
            <IntegrationsView />
          )}
        </main>
      </div>

      {/* Slide-Over Chaos Lab Drawer */}
      <ChaosDrawer
        isOpen={isChaosDrawerOpen}
        onClose={() => setIsChaosDrawerOpen(false)}
        onTriggerScenario={handleTriggerScenario}
        onToggleTraffic={handleToggleTraffic}
        onRetrainModel={handleRetrainModel}
        isTrafficActive={status?.traffic_active ?? false}
        loading={loading}
      />

      {/* Connect Service Modal */}
      <ConnectServiceModal
        isOpen={isConnectModalOpen}
        onClose={() => setIsConnectModalOpen(false)}
      />
    </div>
  );
};
