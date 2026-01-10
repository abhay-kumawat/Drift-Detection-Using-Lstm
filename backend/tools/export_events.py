#!/usr/bin/env python3
"""Export tracking events to CSV or JSON.
Usage:
  python tools/export_events.py --format csv --out exports/all_events_<timestamp>.csv
  python tools/export_events.py --format json --out exports/all_events_<timestamp>.json

Default: CSV to exports/all_events_<timestamp>.csv
"""
import os
import csv
import json
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv
from pymongo import MongoClient
import argparse

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / '.env')

MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017/')
DB_NAME = os.environ.get('DB_NAME', 'test_database')

parser = argparse.ArgumentParser()
parser.add_argument('--format', choices=('csv', 'json'), default='csv')
parser.add_argument('--out', type=str, default=None)
args = parser.parse_args()

now = datetime.utcnow().strftime('%Y%m%dT%H%M%SZ')
exports_dir = ROOT / 'exports'
exports_dir.mkdir(parents=True, exist_ok=True)

if args.out:
    out_path = Path(args.out)
else:
    out_path = exports_dir / f'all_events_{now}.{args.format}'

client = MongoClient(MONGO_URL)
db = client[DB_NAME]

cursor = db.tracking_events.find({}).sort('timestamp', 1)

if args.format == 'json':
    results = []
    for doc in cursor:
        doc = doc.copy()
        doc['id'] = str(doc.pop('_id')) if '_id' in doc else None
        if isinstance(doc.get('timestamp'), datetime):
            doc['timestamp'] = doc['timestamp'].isoformat()
        results.append(doc)
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(results, f, indent=2, ensure_ascii=False)
    print('Wrote', out_path)
else:
    # CSV
    fieldnames = ['id', 'session_id', 'event_type', 'timestamp', 'data']
    with open(out_path, 'w', encoding='utf-8', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for doc in cursor:
            row = {
                'id': str(doc.get('_id')) if doc.get('_id') else '',
                'session_id': doc.get('session_id', ''),
                'event_type': doc.get('event_type', ''),
                'timestamp': doc.get('timestamp').isoformat() if isinstance(doc.get('timestamp'), datetime) else str(doc.get('timestamp', '')),
                'data': json.dumps(doc.get('data', {}), separators=(',', ':'), ensure_ascii=False)
            }
            writer.writerow(row)
    print('Wrote', out_path)

client.close()