#!/usr/bin/env python3
"""Quick test client for WebSocket event pushes.
Usage: python tools/ws_client_test.py <session_id>
"""
import os
import sys
import time
import json
from websocket import WebSocketApp

API = os.environ.get('BACKEND_API', 'http://127.0.0.1:8000')

if len(sys.argv) < 2:
    session_id = input('Session id: ').strip()
else:
    session_id = sys.argv[1]

ws_url = API.replace('http', 'ws') + f'/ws/session/{session_id}'
print('Connecting to', ws_url)

def on_message(ws, message):
    print('MSG:', message)

def on_error(ws, error):
    print('ERROR:', error)

def on_close(ws, close_status_code, close_msg):
    print('CLOSED', close_status_code, close_msg)

def on_open(ws):
    print('OPEN')

ws = WebSocketApp(ws_url, on_message=on_message, on_error=on_error, on_close=on_close, on_open=on_open)
ws.run_forever()