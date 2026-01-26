from fastapi import FastAPI, APIRouter, HTTPException, Request, WebSocket, WebSocketDisconnect, UploadFile, File, Form, Body
from pydantic import BaseModel, Field, ConfigDict
import csv
import io
import json
from urllib.parse import urlparse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import asyncio
from typing import Set, Dict
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
import io
import uuid
import json
import csv
import asyncio
import logging
import ctypes
from typing import List, Dict, Set, Optional
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import random
import time
from datetime import datetime, timezone, timedelta
import pandas as pd
import numpy as np

from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url, tz_aware=True)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Models
class Session(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    start_time: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    end_time: Optional[datetime] = None
    is_active: bool = True

class SessionCreate(BaseModel):
    pass

class TrackingEvent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    event_type: str  # scroll, click, mousemove, idle, visibility, tab_count
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    data: dict = {}

class TrackingEventCreate(BaseModel):
    session_id: str
    event_type: str
    data: dict = {}

class DriftAnalysis(BaseModel):
    is_drifting: bool
    confidence: float
    drift_score: float
    factors: dict
    recommendation: str

class SessionStats(BaseModel):
    session_id: str
    active_time: float
    scroll_count: int
    click_count: int
    mouse_movements: int
    idle_time: float
    tab_switches: int
    drift_detected: bool
    drift_score: float

class WebsiteVisit(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    url: str
    domain: str
    start_time: datetime
    end_time: datetime
    duration: float
    category: str # 'focus', 'distraction', 'neutral'

class WebsiteVisitCreate(BaseModel):
    url: str
    domain: str
    start_time: datetime
    end_time: datetime
    category: str = 'neutral'

class HourlyStats(BaseModel):
    hour: str
    total: float
    focus: float
    distraction: float

class FocusSummary(BaseModel):
    total_focus_min: float
    total_distraction_min: float
    focus_ratio: int

class ActivityStats(BaseModel):
    hourly: List[HourlyStats]
    summary: FocusSummary
    visits: List[WebsiteVisit]
    current_visit: Optional[WebsiteVisit] = None

# Drift Detection Algorithm
class DriftDetector:
    """Rule-based drift detection simulating LSTM behavior"""
    
    @staticmethod
    async def analyze_session(session_id: str, db_instance) -> DriftAnalysis:
        # Get recent events (last 60 seconds)
        cutoff_time = datetime.now(timezone.utc)
        events = await db_instance.tracking_events.find({
            "session_id": session_id,
        }).sort("timestamp", -1).limit(100).to_list(100)
        
        if not events:
            return DriftAnalysis(
                is_drifting=False,
                confidence=0.0,
                drift_score=0.0,
                factors={},
                recommendation="Keep going! Start tracking your activity."
            )
        
        # Calculate metrics
        scroll_count = sum(1 for e in events if e.get('event_type') == 'scroll')
        click_count = sum(1 for e in events if e.get('event_type') == 'click')
        mouse_movements = sum(1 for e in events if e.get('event_type') == 'mousemove')
        idle_events = sum(1 for e in events if e.get('event_type') == 'idle')
        tab_switches = sum(1 for e in events if e.get('event_type') == 'tab_count' and e.get('data', {}).get('count', 1) > 3)
        
        # Drift scoring (0-100)
        drift_score = 0.0
        factors = {}
        
        # High scroll activity without clicks (mindless scrolling)
        if scroll_count > 20 and click_count < 3:
            drift_score += 25
            factors['excessive_scrolling'] = True
        
        # Low interaction (idle)
        if idle_events > 3:
            drift_score += 30
            factors['idle_behavior'] = True
        
        # Too many tabs open (distraction)
        if tab_switches > 2:
            drift_score += 20
            factors['multiple_tabs'] = True
        
        # Erratic mouse movements
        if mouse_movements > 50 and click_count < 5:
            drift_score += 15
            factors['erratic_movement'] = True
        
        # Low activity overall
        total_activity = scroll_count + click_count + mouse_movements
        if total_activity < 10:
            drift_score += 10
            factors['low_activity'] = True
        
        is_drifting = drift_score > 40
        confidence = min(drift_score / 100.0, 0.95)
        
        # Generate recommendation
        if is_drifting:
            if factors.get('idle_behavior'):
                recommendation = "Take a short break or switch tasks to re-engage."
            elif factors.get('excessive_scrolling'):
                recommendation = "Focus on reading content instead of scrolling."
            elif factors.get('multiple_tabs'):
                recommendation = "Close unnecessary tabs to reduce distractions."
            else:
                recommendation = "Refocus on your current task."
        else:
            recommendation = "Great focus! Keep up the good work."
        
        return DriftAnalysis(
            is_drifting=is_drifting,
            confidence=confidence,
            drift_score=drift_score,
            factors=factors,
            recommendation=recommendation
        )

# API Routes
@api_router.get("/")
async def root():
    return {"message": "Focus Drift Detection API", "status": "active"}


@api_router.get("/health")
async def health():
    """Basic health check that also pings MongoDB"""
    try:
        # Ping the server to confirm the DB is reachable
        await client.admin.command('ping')
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {e}"
    return {"status": "ok", "db": db_status}

@api_router.post("/session/start", response_model=Session)
async def start_session(input: SessionCreate):
    """Start a new tracking session"""
    session = Session()
    doc = session.model_dump()
    # Keep datetimes as native `datetime` objects so MongoDB stores them as BSON dates
    # Pydantic already provides `datetime` objects from the model, so we don't convert to strings.
    await db.sessions.insert_one(doc)
    return session

@api_router.post("/tracking/event")
async def log_tracking_event(input: TrackingEventCreate):
    """Log a tracking event"""
    event = TrackingEvent(**input.model_dump())
    doc = event.model_dump()
    # Keep `timestamp` as a `datetime` so MongoDB stores it as a BSON date
    await db.tracking_events.insert_one(doc)

    # Broadcast the event to any connected websocket clients for this session
    try:
        async with ws_connections_lock:
            conns = list(ws_connections.get(event.session_id, set()))
        payload = {
            "id": event.id,
            "session_id": event.session_id,
            "event_type": event.event_type,
            "timestamp": event.timestamp.isoformat() if isinstance(event.timestamp, datetime) else str(event.timestamp),
            "data": event.data,
        }
        # Send concurrently and remove dead connections
        to_remove = []
        for ws in conns:
            try:
                await ws.send_json(payload)
            except Exception as e:
                logger.warning("Removing websocket for session %s due to send error: %s", event.session_id, e)
                to_remove.append(ws)
        if to_remove:
            async with ws_connections_lock:
                cur = ws_connections.get(event.session_id, set())
                for r in to_remove:
                    cur.discard(r)
                if len(cur) == 0:
                    ws_connections.pop(event.session_id, None)
    except Exception:
        logger.exception("Error broadcasting tracking event")

    return {"status": "logged", "event_id": event.id}

@api_router.get("/tracking/analysis/{session_id}", response_model=DriftAnalysis)
async def get_drift_analysis(session_id: str):
    """Get real-time drift analysis for a session"""
    analysis = await DriftDetector.analyze_session(session_id, db)
    return analysis

@api_router.get("/tracking/events/{session_id}")
async def list_tracking_events(session_id: str, limit: int = 1000):
    """Return recent tracking events for a session."""
    return await get_tracking_events(session_id, limit)

@api_router.get("/session/{session_id}/stats", response_model=SessionStats)
async def get_session_stats(session_id: str):
    """Get statistics for a session"""
    # Get all events for the session
    events = await db.tracking_events.find({"session_id": session_id}).to_list(1000)
    
    if not events:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Calculate stats
    scroll_count = sum(1 for e in events if e.get('event_type') == 'scroll')
    click_count = sum(1 for e in events if e.get('event_type') == 'click')
    mouse_movements = sum(1 for e in events if e.get('event_type') == 'mousemove')
    idle_events = sum(1 for e in events if e.get('event_type') == 'idle')
    
    # Get session
    session_doc = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # `start_time` is stored as a datetime object in MongoDB, so use it directly
    start_time = session_doc['start_time']
    active_time = (datetime.now(timezone.utc) - start_time).total_seconds()
    
    # Get drift analysis
    analysis = await DriftDetector.analyze_session(session_id, db)
    
    return SessionStats(
        session_id=session_id,
        active_time=active_time,
        scroll_count=scroll_count,
        click_count=click_count,
        mouse_movements=mouse_movements,
        idle_time=idle_events * 5.0,  # Assuming 5s idle check
        tab_switches=0,
        drift_detected=analysis.is_drifting,
        drift_score=analysis.drift_score
    )

# --- NEW: Website Usage Tracking Endpoints ---

@api_router.delete("/activity/log")
async def clear_activity_log():
    """Clear all website visit history"""
    await db.website_visits.delete_many({})
    return {"status": "cleared"}

@api_router.post("/activity/log", response_model=WebsiteVisit)
async def log_activity(visit: WebsiteVisitCreate):
    """Log a website visit (real or simulated)"""
    duration = (visit.end_time - visit.start_time).total_seconds()
    doc = visit.model_dump()
    doc['duration'] = duration
    doc['id'] = str(uuid.uuid4())
    await db.website_visits.insert_one(doc)
    return WebsiteVisit(**doc)

@api_router.post("/activity/demo")
async def generate_demo_data():
    """Generate realistic fake data for demonstration, sequential leading up to now"""
    await db.website_visits.delete_many({}) # Clear old demo data
    
    sites = [
        {'domain': 'github.com', 'cat': 'focus', 'urls': ['github.com/org/repo', 'github.com/issues', 'github.com/pulls']},
        {'domain': 'stackoverflow.com', 'cat': 'focus', 'urls': ['stackoverflow.com/questions/123456', 'stackoverflow.com/questions/987654']},
        {'domain': 'youtube.com', 'cat': 'distraction', 'urls': ['youtube.com/watch?v=dQw4w9WgXcQ', 'youtube.com/shorts/abc', 'youtube.com/feed/subscriptions']},
        {'domain': 'twitter.com', 'cat': 'distraction', 'urls': ['twitter.com/home', 'twitter.com/notifications']},
        {'domain': 'localhost', 'cat': 'focus', 'urls': ['localhost:3000/dashboard']},
        {'domain': 'docs.python.org', 'cat': 'focus', 'urls': ['docs.python.org/3/library/asyncio', 'docs.python.org/3/tutorial']},
        {'domain': 'reddit.com', 'cat': 'distraction', 'urls': ['reddit.com/r/programming', 'reddit.com/r/aww']},
        {'domain': 'claude.ai', 'cat': 'focus', 'urls': ['claude.ai/chat/new']}
    ]
    
    now = datetime.now(timezone.utc)
    visits = []
    
    # Start from now and work backwards
    current_time = now
    
    # Generate ~30-40 fake visits over the last 6-8 hours
    for i in range(40):
        site = random.choice(sites)
        
        # Duration: weighted towards longer sessions for focus, shorter for distraction (sometimes)
        if site['cat'] == 'focus':
            duration_sec = random.randint(120, 3600) # 2 mins to 60 mins
        else:
            duration_sec = random.randint(30, 900) # 30s to 15 mins

        # End time of this visit is the current_time pointer
        # Start time is end - duration
        end_time = current_time
        start_time = end_time - timedelta(seconds=duration_sec)
        
        visits.append({
            'id': str(uuid.uuid4()),
            'url': random.choice(site['urls']),
            'domain': site['domain'],
            'start_time': start_time,
            'end_time': end_time,
            'duration': duration_sec,
            'category': site['cat']
        })
        
        # Move current_time pointer back: gap of 5s to 2 mins between sites
        gap = random.randint(5, 120)
        current_time = start_time - timedelta(seconds=gap)

    # Reverse list so it's chronological if needed, but MongoDB sorts by time anyway
    if visits:
        await db.website_visits.insert_many(visits)
        
    return {"status": "generated", "count": len(visits)}

@api_router.get("/activity/stats", response_model=ActivityStats)
async def get_activity_stats():
    """Get aggregated hourly stats and recent visits"""
    now = datetime.now(timezone.utc)
    start_of_day = now.replace(hour=0, minute=0, second=0, microsecond=0)
    
    # 1. Recent Visits (Raw Log)
    visits = await db.website_visits.find().sort("end_time", -1).limit(50).to_list(50)
    recent_visits = []
    for v in visits:
        v['id'] = str(v.pop('_id', '')) or v.get('id')
        recent_visits.append(WebsiteVisit(**v))

    # 2. Hourly Distribution
    pipeline = [
        {"$match": {"start_time": {"$gte": start_of_day}}},
        {"$project": {
            "hour": {"$hour": "$start_time"},
            "duration": 1,
            "category": 1
        }},
        {"$group": {
            "_id": "$hour",
            "total_duration": {"$sum": "$duration"},
            "focus_duration": {"$sum": {"$cond": [{"$eq": ["$category", "focus"]}, "$duration", 0]}},
            "distract_duration": {"$sum": {"$cond": [{"$eq": ["$category", "distraction"]}, "$duration", 0]}}
        }},
        {"$sort": {"_id": 1}}
    ]
    hourly_data = await db.website_visits.aggregate(pipeline).to_list(24)
    
    # Format for chart: "09:00", etc.
    hourly_stats = []
    for h in hourly_data:
        hour_int = h['_id']
        hourly_stats.append(HourlyStats(
            hour=f"{hour_int:02}:00",
            total=round(h['total_duration'] / 60, 1), # minutes
            focus=round(h['focus_duration'] / 60, 1),
            distraction=round(h['distract_duration'] / 60, 1)
        ))

    # 3. Focus vs Distraction Totals
    total_focus = sum(h.focus for h in hourly_stats)
    total_distract = sum(h.distraction for h in hourly_stats)
    
    summary = FocusSummary(
        total_focus_min=total_focus,
        total_distraction_min=total_distract,
        focus_ratio=round(total_focus / (total_focus + total_distract) * 100) if (total_focus + total_distract) > 0 else 100
    )

    # Get current active window if tracking
    current_visit = None
    if tracker and tracker.current_window:
        title = tracker.current_window
        clean_name, domain = tracker.parse_window_title(title)
        category = tracker.determine_category(title)
        current_visit = WebsiteVisit(
            id="live",
            url=title,
            domain=clean_name,
            start_time=tracker.start_time if tracker.start_time else datetime.now(timezone.utc),
            end_time=datetime.now(timezone.utc), # Placeholder for live view
            duration=0,
            category=category
        )

    return ActivityStats(
        hourly=hourly_stats,
        summary=summary,
        visits=recent_visits,
        current_visit=current_visit
    )


# In-memory WebSocket registry: session_id -> set of WebSocket connections
ws_connections: Dict[str, Set[WebSocket]] = {}
ws_connections_lock = asyncio.Lock()


# --- Real-time Window Tracking ---

class WindowTracker:
    def __init__(self, db):
        self.db = db
        self.active_window_title = None
        self.active_start_time = None
        self.running = False
        self.current_window = None
        self.start_time = None
        self.start_time = None
        try:
            self.user32 = ctypes.windll.user32
        except Exception:
            self.user32 = None  # Not on Windows (Linux/macOS: user32 unavailable)
        self.last_save = 0
        self.last_save = 0

    def get_active_window_title(self):
        hwnd = self.user32.GetForegroundWindow()
        length = self.user32.GetWindowTextLengthW(hwnd)
        buff = ctypes.create_unicode_buffer(length + 1)
        self.user32.GetWindowTextW(hwnd, buff, length + 1)
        return buff.value

    def parse_window_title(self, title):
        """Extract clean site name and domain from window title"""
        if not title: return "Unknown", "unknown"
        
        # 1. Strip common browser suffixes
        suffixes = [
            ' - Google Chrome', ' - Microsoft Edge', ' - Mozilla Firefox', ' - Opera', ' - Brave', 
            ' - Vivaldi', ' - Internet Explorer', ' - Safari', ' - Tor Browser',
            ' | Microsoft Teams', ' - Discord', ' - Slack', ' - Visual Studio Code', ' - Cursor'
        ]
        
        clean_title = title
        for suffix in suffixes:
            if title.endswith(suffix):
                clean_title = title[:-len(suffix)]
                break
                
        # 2. Extract domain/site name
        # If it's a URL-like title or has specific branding
        lower_title = clean_title.lower()
        
        # Map common sites to clean names and domains
        site_map = {
            'youtube': ('YouTube', 'youtube.com'),
            'github': ('GitHub', 'github.com'),
            'stackoverflow': ('Stack Overflow', 'stackoverflow.com'),
            'google search': ('Google', 'google.com'),
            'google docs': ('Google Docs', 'docs.google.com'),
            'gmail': ('Gmail', 'mail.google.com'),
            'reddit': ('Reddit', 'reddit.com'),
            'twitter': ('X / Twitter', 'twitter.com'),
            'x': ('X / Twitter', 'twitter.com'),
            'facebook': ('Facebook', 'facebook.com'),
            'instagram': ('Instagram', 'instagram.com'),
            'linkedin': ('LinkedIn', 'linkedin.com'),
            'netflix': ('Netflix', 'netflix.com'),
            'chatgpt': ('ChatGPT', 'chatgpt.com'),
            'claude': ('Claude', 'claude.ai'),
            'bing': ('Bing', 'bing.com'),
            'whatsapp': ('WhatsApp', 'whatsapp.com'),
            'spotify': ('Spotify', 'spotify.com'),
            'localhost': ('Localhost', 'localhost'),
            'react app': ('React App', 'localhost')
        }
        
        for key, (name, domain) in site_map.items():
            if key in lower_title:
                return name, domain

        # Fallback: Use the last part of the title as the 'Site Name' if " - " exists
        # e.g. "Some Article - The New York Times" -> "The New York Times"
        parts = clean_title.split(' - ')
        if len(parts) > 1:
            potential_site = parts[-1].strip()
            # If the potential site is short enough, use it
            if len(potential_site) < 30:
                return potential_site, potential_site.replace(' ', '').lower() + '.com'
        
        return clean_title[:40], 'unknown'

    def determine_category(self, title):
        title = title.lower()
        distractions = ['youtube', 'twitter', 'facebook', 'reddit', 'netflix', 'instagram', 'whatsapp', 'tiktok']
        focus = ['code', 'visual studio', 'cursor', 'terminal', 'cmd', 'powershell', 'docs', 'stackoverflow', 'claude', 'gpt', 'pycharm', 'intellij', 'github', 'canvas']
        
        if any(d in title for d in distractions):
            return 'distraction'
        if any(f in title for f in focus):
            return 'focus'
        return 'neutral' # Default to neutral instead of focus

    async def loop(self):
        self.running = True
        if not self.user32:
            logger.warning("Window tracking disabled: Not on Windows")
            return
        logger.info("Starting Window Tracker...")
        while self.running:
            try:
                title = self.get_active_window_title()
                now = datetime.now(timezone.utc)

                if self.current_window != title:
                    # Window changed: Finalize previous if exists
                    if self.current_window and self.start_time:
                         pass # It's already been updating continuously

                    # Start new visit
                    self.current_window = title
                    self.start_time = now
                    self.current_visit_id = str(uuid.uuid4())
                    
                    # Initial insert
                    await self.log_visit(self.current_window, self.start_time, now, self.current_visit_id)
                else:
                    # Same window: Update end_time and duration of current visit
                    if self.current_window and hasattr(self, 'current_visit_id'):
                         duration = (now - self.start_time).total_seconds()
                         await self.db.website_visits.update_one(
                             {'id': self.current_visit_id},
                             {'$set': {'end_time': now, 'duration': duration}}
                         )

                await asyncio.sleep(1) 
            except Exception as e:
                logger.error(f"Window tracker error: {e}")
                await asyncio.sleep(5)

    async def log_visit(self, title, start, end, visit_id):
        if not title: return
        duration = (end - start).total_seconds()
        
        category = self.determine_category(title)
        
        # Use new parser
        clean_name, domain = self.parse_window_title(title)
        
        # Use the original full title as the 'url' description, but clean name for display
        visit = {
            'id': visit_id,
            'url': title,  # Full window title
            'domain': clean_name, # Display name (e.g. "YouTube")
            'start_time': start,
            'end_time': end,
            'duration': duration,
            'category': category
        }
        await self.db.website_visits.insert_one(visit)

    def stop(self):
        self.running = False



async def create_indexes():
    await db.sessions.create_index([("id", 1)], unique=True)
    await db.tracking_events.create_index([("session_id", 1)])
    await db.tracking_events.create_index([("timestamp", -1)])
    await db.website_visits.create_index([("start_time", -1)])
    try:
        await db.analytics_reports.create_index([("created_at", -1)])
    except Exception:
        pass  # Optional collection; may not exist yet


tracker = None

@app.on_event("startup")
async def startup_event():
    # ... existing indexes ...
    await create_indexes()
    
    # Start tracker
    global tracker
    tracker = WindowTracker(db)
    asyncio.create_task(tracker.loop())

@app.on_event("shutdown")
async def shutdown_event():
    if tracker:
        tracker.stop()

async def get_tracking_events(session_id: str, limit: int = 1000):
    """Return recent tracking events for a session (debug endpoint)"""
    events = await db.tracking_events.find({"session_id": session_id}).sort("timestamp", -1).limit(limit).to_list(limit)
    # Convert MongoDB-specific types to JSON-serializable values
    for e in events:
        if '_id' in e:
            e['id'] = str(e.pop('_id'))
        # Normalize timestamp to ISO string for consistent client display
        if isinstance(e.get('timestamp'), datetime):
            e['timestamp'] = e['timestamp'].isoformat()
    return {"events": events}


@api_router.websocket("/ws/session/{session_id}")
async def websocket_endpoint(websocket: WebSocket, session_id: str):
    """WebSocket endpoint that clients connect to for real-time event pushes."""
    await websocket.accept()
    # Register
    async with ws_connections_lock:
        ws_connections.setdefault(session_id, set()).add(websocket)
        logger.info("WebSocket connected for session %s (total %d)", session_id, len(ws_connections[session_id]))

    try:
        # Keep connection open. If client sends data, ignore (server-push only)
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        # Remove connection
        async with ws_connections_lock:
            conns = ws_connections.get(session_id)
            if conns and websocket in conns:
                conns.remove(websocket)
            if conns is not None and len(conns) == 0:
                ws_connections.pop(session_id, None)
        logger.info("WebSocket disconnected for session %s", session_id)























# Debug endpoint: runs training pipeline and returns constructed report (no DB write) for debugging




# Import the user's model logic
from model import predict_model

@api_router.post('/predict')
async def predict_endpoint(file: UploadFile = File(...)):
    """Endpoint for the specific Attention-LSTM model prediction requested by user."""
    try:
        content = await file.read()
        s = content.decode('utf-8')
        df = pd.read_csv(io.StringIO(s))
        result = predict_model(df)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Prediction error: {e}")

@api_router.post('/model/score')
async def score_model(file: UploadFile | None = File(None), payload: dict | None = Body(None), report_id: str | None = None):
    """Score an uploaded dataset using the latest trained model (or by report_id).

    Returns per-domain aggregated prediction stats and time series per minute.
    """
    # Select model report



@api_router.get('/analytics/reports')
async def list_reports(limit: int = 20):
    docs = await db.analytics_reports.find().sort('created_at', -1).limit(limit).to_list(limit)
    for d in docs:
        if isinstance(d.get('_id'), object):
            d['id'] = str(d.pop('_id'))
        if isinstance(d.get('created_at'), datetime):
            d['created_at'] = d['created_at'].isoformat()
    return {'reports': docs}


@api_router.get('/analytics/summary')
async def analytics_summary(limit: int = 20):
    docs = await db.analytics_summary.find().sort('total_duration', -1).limit(limit).to_list(limit)
    out = []
    for d in docs:
        out.append({
            'domain': d.get('domain'),
            'total_duration': d.get('total_duration', 0),
            'count': d.get('count', 0),
            'last_seen': d.get('last_seen').isoformat() if isinstance(d.get('last_seen'), datetime) else d.get('last_seen')
        })
    return {'summary': out}

@api_router.delete("/session/{session_id}")
async def end_session(session_id: str):
    """End a tracking session"""
    result = await db.sessions.update_one(
        {"id": session_id},
        {"$set": {
            "is_active": False,
            "end_time": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Session not found")
    
    return {"status": "session_ended", "session_id": session_id}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

from mangum import Mangum
handler = Mangum(app)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Simple request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.time()
    try:
        response = await call_next(request)
    except Exception as e:
        # Log exception and re-raise so normal error handling continues
        duration_ms = (time.time() - start) * 1000
        logger.exception("%s %s raised an exception after %.2fms: %s", request.method, request.url.path, duration_ms, e)
        raise
    duration_ms = (time.time() - start) * 1000
    logger.info("%s %s completed_in=%.2fms status_code=%s", request.method, request.url.path, duration_ms, response.status_code)
    return response

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()