#!/usr/bin/env python3
"""Simple poller to tail recent events for a session.
Usage: python tools/monitor_events.py <session_id>
Set BACKEND_API env var to override default (http://127.0.0.1:8000/api)
"""
import os
import sys
import time
import requests

API = os.environ.get("BACKEND_API", "http://127.0.0.1:8000/api")

if len(sys.argv) < 2:
    session_id = input("Session id: ").strip()
else:
    session_id = sys.argv[1]

seen_ids = set()
print(f"Polling {API}/tracking/events/{session_id} every 2s. Ctrl-C to stop.")
try:
    while True:
        try:
            r = requests.get(f"{API}/tracking/events/{session_id}")
            if r.status_code == 200:
                events = r.json().get("events", [])
                # Show oldest first
                for e in reversed(events):
                    eid = e.get("id")
                    if eid not in seen_ids:
                        ts = e.get("timestamp")
                        et = e.get("event_type")
                        data = e.get("data")
                        print(f"{ts} {et} {data}")
                        seen_ids.add(eid)
            else:
                print("Error fetching events:", r.status_code, r.text)
        except Exception as exc:
            print("Error polling events:", exc)
        time.sleep(2)
except KeyboardInterrupt:
    print("Stopped.")
