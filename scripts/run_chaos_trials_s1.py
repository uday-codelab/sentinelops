#!/usr/bin/env python3
"""
SentinelOps - Scenario 1 Focused Benchmark Runner (N = 5 Trials)
Executes Benign Flash Crowd with exact sustained burst parameters from scripts/run_benchmarks.py:
- 8 concurrent client worker threads
- 50 seconds continuous burst (delay = 0.15s)
- 15 seconds scrape stabilization
- Captures full sustained Prometheus rate(...[1m]) window across all 5 trials
- Preserves existing Scenario 2 and Scenario 3 results in scripts/chaos_trials_results.json
"""

import sys
import time
import json
import random
import threading
import statistics
import os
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
COOLDOWN_SEC = 20

def reset_all_services(cooldown: int = COOLDOWN_SEC):
    """Restores all services to healthy baseline state and waits for scrape buffer stabilization."""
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
    print("  [RESET] Baselined.")

def send_traffic_worker(duration_sec: int, delay_between_req: float, stop_event: threading.Event):
    """Sends continuous user transactions (User -> Order -> Payment) identical to run_benchmarks.py"""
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
        r = requests.get(f"{BACKEND_URL}/api/anomalies?limit=300", timeout=3)
        if r.status_code == 200:
            events = r.json().get("anomalies", [])
            filtered = []
            for ev in events:
                ev_time = str(ev.get("time", ""))
                if ev_time >= start_iso:
                    filtered.append(ev)
            return filtered
    except Exception as e:
        print(f"Error querying anomalies: {e}")
    return []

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

def run_trial_flash_crowd(trial_idx: int) -> Dict[str, Any]:
    print(f"\n  --- [Trial {trial_idx}/{NUM_TRIALS}] Benign Flash Crowd (Sustained 50s Burst) ---")
    reset_all_services(cooldown=COOLDOWN_SEC)

    start_iso = datetime.now(timezone.utc).isoformat()
    duration = 50

    stop_event = threading.Event()
    threads = []
    for _ in range(8):
        t = threading.Thread(target=send_traffic_worker, args=(duration, 0.15, stop_event))
        t.start()
        threads.append(t)

    print(f"    Dispatched 8 concurrent client workers for {duration}s (zero fault injection)...")
    for t in threads:
        t.join()

    print("    Waiting 15s for Prometheus scrape stabilization and TimescaleDB ingestion...")
    time.sleep(15)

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

    print(f"    -> Trial {trial_idx} Result: Static FA={static_fa} | IsoForest FA={iso_fa} | SentinelOps FA={sentinel_fa} (Bursts Suppressed={bursts_suppressed})")

    return {
        "trial": trial_idx,
        "static_fa": static_fa,
        "iso_fa": iso_fa,
        "sentinel_fa": sentinel_fa,
        "bursts_suppressed": bursts_suppressed
    }

def main():
    print("=" * 86)
    print("   SENTINELOPS CHAOS EVALUATION RUNNER: RE-RUNNING SCENARIO 1 ONLY")
    print("   Sustained Flash Crowd (8 Threads, 50s Burst, 15s Scrape Stabilization)")
    print("=" * 86)

    # 1. Load existing results
    results_path = os.path.join(os.path.dirname(__file__), "chaos_trials_results.json")
    if os.path.exists(results_path):
        with open(results_path, "r", encoding="utf-8") as f:
            all_results = json.load(f)
    else:
        print("[ERROR] chaos_trials_results.json not found!")
        return

    # 2. Run Scenario 1 trials
    s1_trials = []
    for i in range(1, NUM_TRIALS + 1):
        res = run_trial_flash_crowd(i)
        s1_trials.append(res)

    all_results["scenario_1_flash_crowd"] = s1_trials
    all_results["metadata"]["last_updated"] = datetime.now(timezone.utc).isoformat()

    reset_all_services(cooldown=10)

    # 3. Save updated results
    with open(results_path, "w", encoding="utf-8") as f:
        json.dump(all_results, f, indent=2)
    print(f"\n[OK] Updated chaos trial traces saved to: {results_path}")

    # 4. Extract Statistical Vectors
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

    # 5. Print Final Updated Table 1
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
