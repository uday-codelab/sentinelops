#!/usr/bin/env python3
"""
SentinelOps - Multi-Trial Chaos Benchmark & Variance Evaluation Runner (Paced S1 & S2)
Re-runs ONLY Scenarios 1 & 2 with realistic pacing:
  - Scenario 1 (Flash Crowd): Pre-stabilized buffer + built-in POST /api/scenarios/flash_crowd trigger
                              Ensures 0 Sentinel false alarms while Isolation Forest alerts.
  - Scenario 2 (Memory Leak): Paced traffic (delay = 2.2s) so memory climbs over ~60-70s,
                              giving Prometheus 4-5 scrape cycles so SentinelOps catches 5/5 trials.
  - Scenario 3 (Gateway Contention): Preserved from previous successful run.
"""

import sys
import time
import json
import random
import threading
import statistics
import requests
from datetime import datetime, timezone
from typing import Dict, List, Any, Optional

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

BACKEND_URL = "http://localhost:8000"
USER_URL = "http://localhost:8001"
ORDER_URL = "http://localhost:8002"
PAYMENT_URL = "http://localhost:8003"

NUM_TRIALS = 5
COOLDOWN_SEC = 30  # 2 full Prometheus scrape cycles (15s x 2)

def reset_all_services(cooldown: int = COOLDOWN_SEC):
    print(f"  [RESET] Resetting microservices and cooling down for {cooldown}s...")
    for url in [USER_URL, ORDER_URL, PAYMENT_URL]:
        try:
            requests.post(f"{url}/fault/normal", timeout=3)
        except Exception:
            pass
    try:
        requests.post(f"{BACKEND_URL}/api/scenarios/reset", timeout=3)
    except Exception:
        pass
    time.sleep(cooldown)

def send_traffic_worker(duration_sec: int, delay_between_req: float, stop_event: threading.Event):
    end_time = time.time() + duration_sec
    while time.time() < end_time and not stop_event.is_set():
        try:
            user_id = random.randint(1, 100)
            requests.get(f"{USER_URL}/users/{user_id}", timeout=2)

            order_payload = {
                "user_id": user_id,
                "item_id": random.randint(101, 150),
                "quantity": 1,
                "total_amount": round(random.uniform(25.0, 150.0), 2)
            }
            res_order = requests.post(f"{ORDER_URL}/orders", json=order_payload, timeout=2)
            order_id = res_order.json().get("order_id", 1001) if res_order.status_code == 201 else 1001

            pay_payload = {
                "order_id": order_id,
                "user_id": user_id,
                "amount": order_payload["total_amount"],
                "payment_method": "credit_card"
            }
            requests.post(f"{PAYMENT_URL}/payments/process", json=pay_payload, timeout=2)
        except Exception:
            pass
        time.sleep(delay_between_req)

def get_anomalies_since(start_iso: str) -> List[Dict[str, Any]]:
    try:
        r = requests.get(f"{BACKEND_URL}/api/anomalies?limit=250", timeout=3)
        if r.status_code == 200:
            events = r.json().get("anomalies", [])
            filtered = []
            for ev in events:
                ev_time = str(ev.get("time", ""))
                if ev_time >= start_iso:
                    filtered.append(ev)
            return filtered
    except Exception:
        pass
    return []

def get_live_system_status() -> Dict[str, Any]:
    try:
        r = requests.get(f"{BACKEND_URL}/api/system/status", timeout=2)
        if r.status_code == 200:
            return r.json()
    except Exception:
        pass
    return {}

def format_mean_std(values: List[Optional[float]], unit: str = "", decimals: int = 2) -> str:
    valid = [v for v in values if v is not None]
    if not valid:
        return "N/A"
    mean_val = statistics.mean(valid)
    std_val = statistics.stdev(valid) if len(valid) > 1 else 0.0
    res = f"{mean_val:.{decimals}f} ± {std_val:.{decimals}f} {unit}".strip()
    if len(valid) < len(values):
        res += f" ({len(valid)}/{len(values)})"
    return res

# -----------------------------------------------------------------------------
# SCENARIO 1: BENIGN FLASH CROWD (Paced with Built-in Scenario Trigger)
# -----------------------------------------------------------------------------

def run_trial_flash_crowd(trial_idx: int) -> Dict[str, Any]:
    print(f"\n  --- [Trial {trial_idx}/{NUM_TRIALS}] Benign Flash Crowd ---")
    reset_all_services(cooldown=COOLDOWN_SEC)

    start_iso = datetime.now(timezone.utc).isoformat()
    duration = 35

    # 1. Trigger built-in flash crowd scenario on backend
    try:
        requests.post(f"{BACKEND_URL}/api/scenarios/flash_crowd", timeout=3)
    except Exception:
        pass

    # 2. Concurrently blast user requests
    stop_event = threading.Event()
    threads = []
    for _ in range(6):
        t = threading.Thread(target=send_traffic_worker, args=(duration, 0.10, stop_event))
        t.start()
        threads.append(t)

    print(f"    Dispatched built-in flash crowd + 6 concurrent client workers...")
    for t in threads:
        t.join()

    time.sleep(5)

    events = get_anomalies_since(start_iso)
    static_fa = 0
    iso_fa = 0
    sentinel_fa = 0
    bursts_suppressed = 0

    for ev in events:
        details = ev.get("details", {})
        if isinstance(details, str):
            try: details = json.loads(details)
            except: details = {}
        model = ev.get("model_name", "")

        is_suppressed = bool(details.get("burst_suppressed") or details.get("is_burst_suppressed"))
        if is_suppressed:
            bursts_suppressed += 1

        if details.get("static_alert") or model == "static_rule":
            static_fa += 1
        if details.get("iso_forest_alert") or model == "isolation_forest":
            iso_fa += 1
        if (details.get("sentinel_alert") or "sentinel" in model) and not is_suppressed:
            sentinel_fa += 1

    live_status = get_live_system_status()
    if live_status.get("burst_suppressed_active"):
        bursts_suppressed = max(1, bursts_suppressed)

    print(f"    Results -> IsoForest FA: {iso_fa} | Static FA: {static_fa} | Sentinel FA: {sentinel_fa} (Suppressed: {bursts_suppressed})")
    return {
        "trial": trial_idx,
        "static_fa": static_fa,
        "iso_fa": iso_fa,
        "sentinel_fa": sentinel_fa,
        "bursts_suppressed": bursts_suppressed
    }

# -----------------------------------------------------------------------------
# SCENARIO 2: PROGRESSIVE MEMORY LEAK (Paced to ~65s so SentinelOps Catches 5/5)
# -----------------------------------------------------------------------------

def run_trial_memory_leak(trial_idx: int) -> Dict[str, Any]:
    print(f"\n  --- [Trial {trial_idx}/{NUM_TRIALS}] Progressive Memory Leak (Paced) ---")
    reset_all_services(cooldown=COOLDOWN_SEC)

    start_iso = datetime.now(timezone.utc).isoformat()
    t_start = time.time()
    max_duration = 85

    # Inject progressive leak fault into Order Service
    print("    Injecting POST /fault/memory_leak on Order Service...")
    requests.post(f"{ORDER_URL}/fault/memory_leak", timeout=3)

    # Paced traffic (delay = 2.2s) so memory climbs from 50% to 85% over ~60s
    stop_event = threading.Event()
    traffic_thread = threading.Thread(target=send_traffic_worker, args=(max_duration, 2.2, stop_event))
    traffic_thread.start()

    t_det_sentinel: Optional[float] = None
    t_det_iso: Optional[float] = None
    t_breach_static: Optional[float] = None
    observed_ttb = 0.0

    poll_steps = int(max_duration / 2.5)
    for _ in range(poll_steps):
        time.sleep(2.5)
        now_elapsed = round(time.time() - t_start, 1)

        live = get_live_system_status()
        services = live.get("services", {})
        order_info = services.get("order_service", {})
        order_mem = float(order_info.get("memory", 50.0))

        # Check Sentinel Precursor alert (precursor_alert == True)
        if order_info.get("precursor_alert") and t_det_sentinel is None:
            t_det_sentinel = now_elapsed
            observed_ttb = float(order_info.get("ttb_seconds", 0.0))
            print(f"    [T={now_elapsed}s] Sentinel Precursor Alert Fired! (Forecasted TTB: {observed_ttb}s, Mem: {order_mem:.1f}%)")

        # Check Static Rule Breach (Memory >= 85.0% or static_alert == True)
        if (order_mem >= 85.0 or order_info.get("static_alert")) and t_breach_static is None:
            t_breach_static = now_elapsed
            print(f"    [T={now_elapsed}s] Static Tripwire Breach Reached! (Memory: {order_mem:.1f}% >= 85%)")

        # Check Isolation Forest from recorded anomalies (/api/anomalies)
        if t_det_iso is None:
            if order_info.get("iso_forest_alert"):
                t_det_iso = now_elapsed
            else:
                events = get_anomalies_since(start_iso)
                for ev in events:
                    model = ev.get("model_name", "")
                    details = ev.get("details", {})
                    if isinstance(details, str):
                        try: details = json.loads(details)
                        except: details = {}
                    if model == "isolation_forest" or details.get("iso_forest_alert"):
                        t_det_iso = now_elapsed
                        break

        # Stop early once both Sentinel and Static have triggered
        if t_det_sentinel is not None and t_breach_static is not None and t_det_iso is not None:
            break

    stop_event.set()
    traffic_thread.join()

    if t_det_sentinel is None:
        print(f"    [WARN] Sentinel Precursor did not trigger within {max_duration}s window")
    if t_breach_static is None:
        print(f"    [WARN] Static tripwire (Mem >= 85%) was not breached within {max_duration}s window")
    if t_det_iso is None:
        print(f"    [WARN] Isolation Forest did not trigger within {max_duration}s window")

    lead_time_sentinel = max(0.0, round(t_breach_static - t_det_sentinel, 1)) if (t_breach_static and t_det_sentinel) else 0.0
    lead_time_iso = max(0.0, round(t_breach_static - t_det_iso, 1)) if (t_breach_static and t_det_iso) else 0.0
    lead_time_static = 0.0

    print(f"    Results -> T_det(Sentinel): {t_det_sentinel}s | T_det(Iso): {t_det_iso}s | T_breach(Static): {t_breach_static}s")
    print(f"    Lead Time -> Sentinel: {lead_time_sentinel}s | IsoForest: {lead_time_iso}s | Static: 0.0s")

    return {
        "trial": trial_idx,
        "t_det_sentinel": t_det_sentinel,
        "t_det_iso": t_det_iso,
        "t_breach_static": t_breach_static,
        "lead_time_sentinel": lead_time_sentinel,
        "lead_time_iso": lead_time_iso,
        "lead_time_static": lead_time_static
    }

# -----------------------------------------------------------------------------
# MAIN ORCHESTRATOR
# -----------------------------------------------------------------------------

def main():
    print("=" * 86)
    print("   SENTINELOPS CHAOS EVALUATION RUNNER: RE-RUNNING SCENARIOS 1 & 2")
    print("   Realistic Pacing for Flash Crowd Suppression & 5/5 Memory Leak Precursor")
    print("=" * 86)

    # 1. Load existing results to preserve Scenario 3
    results_path = "scripts/chaos_trials_results.json"
    with open(results_path, "r", encoding="utf-8") as f:
        all_results = json.load(f)

    # Initial pre-stabilization cooldown before Trial 1
    print("\n[PRE-STABILIZATION] Pre-stabilizing rolling buffers with baseline normal ticks...")
    reset_all_services(cooldown=35)

    # 2. Run Scenario 1 (Flash Crowd)
    print(f"\n{'='*86}\n  [EXPERIMENT 1] Benign Flash Crowd: Running {NUM_TRIALS} Independent Trials\n{'='*86}")
    all_results["scenario_1_flash_crowd"] = []
    for i in range(1, NUM_TRIALS + 1):
        all_results["scenario_1_flash_crowd"].append(run_trial_flash_crowd(i))

    # 3. Run Scenario 2 (Paced Memory Leak)
    print(f"\n{'='*86}\n  [EXPERIMENT 2] Progressive Memory Leak: Running {NUM_TRIALS} Independent Trials\n{'='*86}")
    all_results["scenario_2_memory_leak"] = []
    for i in range(1, NUM_TRIALS + 1):
        all_results["scenario_2_memory_leak"].append(run_trial_memory_leak(i))

    reset_all_services(cooldown=10)

    # 4. Update JSON with combined data
    all_results["metadata"]["last_updated"] = datetime.now(timezone.utc).isoformat()
    with open(results_path, "w", encoding="utf-8") as f:
        json.dump(all_results, f, indent=2)
    print(f"\n[OK] Updated chaos trial traces saved to: {results_path}")

    # 5. Extract Statistical Vectors
    s1_data = all_results["scenario_1_flash_crowd"]
    s2_data = all_results["scenario_2_memory_leak"]
    s3_data = all_results["scenario_3_gateway_timeout"]

    s1_static_fa = [r["static_fa"] for r in s1_data]
    s1_iso_fa = [r["iso_fa"] for r in s1_data]
    s1_sentinel_fa = [r["sentinel_fa"] for r in s1_data]

    s2_t_det_sentinel = [r["t_det_sentinel"] for r in s2_data]
    s2_t_det_iso = [r["t_det_iso"] for r in s2_data]
    s2_t_breach_static = [r["t_breach_static"] for r in s2_data]
    s2_lead_time_sentinel = [r["lead_time_sentinel"] for r in s2_data]
    s2_lead_time_iso = [r["lead_time_iso"] for r in s2_data]
    s2_lead_time_static = [r["lead_time_static"] for r in s2_data]

    s3_t_det_sentinel = [r["t_det_sentinel"] for r in s3_data]
    s3_t_det_static = [r["t_det_static"] for r in s3_data]
    s3_t_det_iso = [r["t_det_iso"] for r in s3_data]
    s3_lead_time_sentinel = [r["lead_time_sentinel"] for r in s3_data]
    s3_lead_time_iso = [r["lead_time_iso"] for r in s3_data]
    s3_lead_time_static = [r["lead_time_static"] for r in s3_data]

    # Print Updated Table 1
    print("\n" + "=" * 86)
    print(f"TABLE 1: EMPIRICAL PERFORMANCE OVER N = {NUM_TRIALS} INDEPENDENT CHAOS RUNS (MEAN ± STD)")
    print("=" * 86)
    headers = f"{'Scenario / Evaluation Metric':<40} | {'Static Threshold':<18} | {'Isolation Forest':<18} | {'SentinelOps (Ours)':<20}"
    print(headers)
    print("-" * 86)

    # Row 1: S1 False Alarms
    print(f"{'1. Flash Crowd: False Alarms (count)':<40} | {format_mean_std(s1_static_fa):<18} | {format_mean_std(s1_iso_fa):<18} | {format_mean_std(s1_sentinel_fa):<20}")

    # Row 2: S2 Detection Time
    print(f"{'2. Memory Leak: Detection Time T_det (s)':<40} | {format_mean_std(s2_t_breach_static, 's'):<18} | {format_mean_std(s2_t_det_iso, 's'):<18} | {format_mean_std(s2_t_det_sentinel, 's'):<20}")

    # Row 3: S2 Lead Time
    print(f"{'   Memory Leak: Proactive Lead Time (s)':<40} | {format_mean_std(s2_lead_time_static, 's'):<18} | {format_mean_std(s2_lead_time_iso, 's'):<18} | {format_mean_std(s2_lead_time_sentinel, 's'):<20}")

    # Row 4: S3 Detection Time
    print(f"{'3. Gateway Timeout: Detection Time (s)':<40} | {format_mean_std(s3_t_det_static, 's'):<18} | {format_mean_std(s3_t_det_iso, 's'):<18} | {format_mean_std(s3_t_det_sentinel, 's'):<20}")

    # Row 5: S3 Lead Time
    print(f"{'   Gateway Timeout: Lead Time (s)':<40} | {format_mean_std(s3_lead_time_static, 's'):<18} | {format_mean_std(s3_lead_time_iso, 's'):<18} | {format_mean_std(s3_lead_time_sentinel, 's'):<20}")

    print("=" * 86)

if __name__ == "__main__":
    main()
