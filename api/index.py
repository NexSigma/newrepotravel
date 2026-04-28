"""
Vercel-ready FastAPI serverless function for the AI Travel Planner.
Single entry point — Vercel's Python runtime auto-detects the ASGI `app`.

Mirrors /app/backend/server.py but uses sync PyMongo (warm-friendly on serverless)
and reads env vars directly (Vercel injects them).

Required Vercel Environment Variables:
  MONGO_URL              -- MongoDB Atlas connection string
  DB_NAME                -- Mongo database name (e.g. "travel_planner")
  GROQ_API_KEY           -- (optional but required for AI plan generation)
  GROQ_MODEL             -- (optional, default llama-3.3-70b-versatile)
  UNSPLASH_ACCESS_KEY    -- (optional, falls back to source.unsplash.com)
  CORS_ORIGINS           -- (optional, default "*")
"""
from fastapi import FastAPI, APIRouter, HTTPException
from starlette.middleware.cors import CORSMiddleware
from pymongo import MongoClient
import os
import json
import uuid
import random
import re
from datetime import datetime, timezone, date
from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict
import requests

# ─── Env ─────────────────────────────────────────────────────────────────────
MONGO_URL = os.environ.get("MONGO_URL", "").strip()
DB_NAME = os.environ.get("DB_NAME", "travel_planner").strip()
GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "").strip()
GROQ_MODEL = os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile").strip()
UNSPLASH_ACCESS_KEY = os.environ.get("UNSPLASH_ACCESS_KEY", "").strip()

# Connection cache across warm invocations
_mongo_client: Optional[MongoClient] = None

def _db():
    global _mongo_client
    if not MONGO_URL:
        raise HTTPException(status_code=503, detail="MONGO_URL not configured on the server.")
    if _mongo_client is None:
        _mongo_client = MongoClient(MONGO_URL, serverSelectionTimeoutMS=5000)
    return _mongo_client[DB_NAME]


app = FastAPI(title="AI Travel Planner API")
api_router = APIRouter(prefix="/api")

# ─── Models ──────────────────────────────────────────────────────────────────
class PlanRequest(BaseModel):
    destination: str
    start_date: str
    end_date: str
    food_preferences: List[str] = Field(default_factory=list)
    travelers: int = 2
    budget: Optional[str] = "mid-range"
    origin_city: Optional[str] = None

class FlightSearchRequest(BaseModel):
    origin: str
    destination: str
    depart_date: str
    return_date: Optional[str] = None
    travelers: int = 1

class PlaceImageRequest(BaseModel):
    query: str

class SavedPlan(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    destination: str
    origin: Optional[str] = None
    start_date: str
    end_date: str
    travelers: int = 2
    food_preferences: List[str] = Field(default_factory=list)
    plan: dict
    flights: List[dict] = Field(default_factory=list)
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


POPULAR_DESTINATIONS = [
    {"name": "Paris, France", "tag": "Romance & art"},
    {"name": "Tokyo, Japan", "tag": "Neon & tradition"},
    {"name": "Bali, Indonesia", "tag": "Beach & temples"},
    {"name": "Reykjavik, Iceland", "tag": "Northern lights"},
    {"name": "Santorini, Greece", "tag": "Whitewashed cliffs"},
    {"name": "Kyoto, Japan", "tag": "Zen gardens"},
    {"name": "Barcelona, Spain", "tag": "Gaudí & tapas"},
    {"name": "Marrakech, Morocco", "tag": "Souks & spice"},
    {"name": "New York, USA", "tag": "City that never sleeps"},
    {"name": "Cape Town, South Africa", "tag": "Mountains meet sea"},
    {"name": "Lisbon, Portugal", "tag": "Tiles & trams"},
    {"name": "Rome, Italy", "tag": "Eternal city"},
    {"name": "Queenstown, New Zealand", "tag": "Adventure capital"},
    {"name": "Istanbul, Turkey", "tag": "Two-continent city"},
    {"name": "Bangkok, Thailand", "tag": "Street food paradise"},
    {"name": "Dubai, UAE", "tag": "Skyline & sand"},
    {"name": "Mumbai, India", "tag": "Bollywood beats"},
    {"name": "Goa, India", "tag": "Beach & susegad"},
    {"name": "Jaipur, India", "tag": "Pink palaces"},
    {"name": "Edinburgh, Scotland", "tag": "Castles & whisky"},
]


@api_router.get("/")
def root():
    return {"app": "ai-travel-planner", "ok": True, "runtime": "vercel"}


@api_router.get("/destinations/suggest")
def suggest_destinations(q: str = ""):
    q = q.strip().lower()
    if not q:
        return {"destinations": POPULAR_DESTINATIONS[:8]}
    matches = [d for d in POPULAR_DESTINATIONS if q in d["name"].lower() or q in d["tag"].lower()]
    return {"destinations": matches[:10]}


# ─── Groq helper ─────────────────────────────────────────────────────────────
def _groq_chat(system: str, user: str, json_mode: bool = True, temperature: float = 0.7) -> str:
    if not GROQ_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="GROQ_API_KEY not configured. Add it to your Vercel project environment variables.",
        )
    try:
        from groq import Groq
        client = Groq(api_key=GROQ_API_KEY)
        kwargs = {
            "model": GROQ_MODEL,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "temperature": temperature,
        }
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}
        resp = client.chat.completions.create(**kwargs)
        return resp.choices[0].message.content
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"AI generation failed: {e}")


def _safe_json_loads(text: str) -> dict:
    try:
        return json.loads(text)
    except Exception:
        m = re.search(r"\{.*\}", text, re.DOTALL)
        if m:
            return json.loads(m.group(0))
        raise


def _days_between(start: str, end: str) -> int:
    try:
        return max(1, (date.fromisoformat(end) - date.fromisoformat(start)).days + 1)
    except Exception:
        return 3


def _unsplash_image(query: str) -> str:
    fallback = f"https://source.unsplash.com/featured/?{requests.utils.quote(query)}"
    if not UNSPLASH_ACCESS_KEY:
        return fallback
    try:
        r = requests.get(
            "https://api.unsplash.com/search/photos",
            params={"query": query, "per_page": 1, "orientation": "landscape"},
            headers={"Authorization": f"Client-ID {UNSPLASH_ACCESS_KEY}"},
            timeout=8,
        )
        if r.ok:
            results = (r.json() or {}).get("results") or []
            if results:
                return results[0]["urls"]["regular"]
    except Exception:
        pass
    return fallback


@api_router.post("/place-image")
def place_image(req: PlaceImageRequest):
    return {"url": _unsplash_image(req.query)}


@api_router.post("/plan")
def generate_plan(req: PlanRequest):
    n_days = _days_between(req.start_date, req.end_date)
    foods = ", ".join(req.food_preferences) if req.food_preferences else "any cuisine"
    system = (
        "You are an expert travel planner. Always respond with valid JSON only, no prose. "
        "Use realistic, well-known places, restaurants, and neighborhoods for the destination."
    )
    user = f"""Plan a {n_days}-day trip to {req.destination} for {req.travelers} traveler(s),
budget: {req.budget}, food preferences: {foods}, dates: {req.start_date} to {req.end_date}.

Return ONLY this JSON shape:
{{
  "destination": "{req.destination}",
  "summary": "2-3 sentence overview of the trip vibe",
  "best_time_note": "1-line weather/season tip for the given dates",
  "places": [
    {{"name":"...", "category":"Landmark|Museum|Park|Neighborhood|Viewpoint",
      "must_visit_reason":"1-2 sentences", "lat":0.0, "lng":0.0}}
  ],
  "itinerary": [
    {{"day":1, "title":"Short evocative day title",
      "morning":{{"place":"Name","what":"Activity","why":"1 sentence"}},
      "lunch":{{"place":"Restaurant","cuisine":"Type","why":"1 sentence"}},
      "afternoon":{{"place":"Name","what":"Activity","why":"1 sentence"}},
      "dinner":{{"place":"Restaurant","cuisine":"Type","why":"1 sentence"}},
      "tip":"1 local tip"}}
  ],
  "tips": ["3 short practical tips"]
}}
6-9 places. Exactly {n_days} itinerary days. Real lat/lng. Restaurants match food preferences when possible.
"""
    raw = _groq_chat(system, user, json_mode=True, temperature=0.7)
    plan = _safe_json_loads(raw)
    plan.setdefault("destination", req.destination)
    plan.setdefault("places", [])
    plan.setdefault("itinerary", [])
    return plan


@api_router.post("/flights/search")
def search_flights(req: FlightSearchRequest):
    if GROQ_API_KEY:
        try:
            system = "You are a flight search assistant. Respond ONLY with valid JSON."
            user = f"""Generate 5 realistic-looking flight options from {req.origin} to {req.destination}
on {req.depart_date}{' returning ' + req.return_date if req.return_date else ''}.

Return JSON:
{{"flights":[
  {{"airline":"Airline","flight_no":"AA123","depart_time":"08:30","arrive_time":"14:55",
    "duration":"6h 25m","stops":0,"price_usd":450,"cabin":"Economy"}}
]}}
Mix non-stop and 1-stop, varied prices and times."""
            raw = _groq_chat(system, user, json_mode=True, temperature=0.6)
            data = _safe_json_loads(raw)
            if data.get("flights"):
                return data
        except Exception:
            pass

    airlines = [
        ("Delta", "DL"), ("United", "UA"), ("Lufthansa", "LH"),
        ("Emirates", "EK"), ("Air France", "AF"), ("British Airways", "BA"),
    ]
    flights = []
    for _ in range(5):
        a, code = random.choice(airlines)
        dep_h = random.randint(5, 22)
        dur_h = random.randint(3, 14)
        arr_h = (dep_h + dur_h) % 24
        flights.append({
            "airline": a,
            "flight_no": f"{code}{random.randint(100, 999)}",
            "depart_time": f"{dep_h:02d}:{random.choice(['00','15','30','45'])}",
            "arrive_time": f"{arr_h:02d}:{random.choice(['00','15','30','45'])}",
            "duration": f"{dur_h}h {random.choice([0,15,30,45])}m",
            "stops": random.choice([0, 0, 1]),
            "price_usd": random.randint(280, 1200),
            "cabin": "Economy",
        })
    return {"flights": flights}


@api_router.post("/plans", response_model=SavedPlan)
def save_plan(plan: SavedPlan):
    doc = plan.model_dump()
    _db().travel_plans.insert_one(doc)
    return plan


@api_router.get("/plans", response_model=List[SavedPlan])
def list_plans():
    docs = list(_db().travel_plans.find({}, {"_id": 0}).sort("created_at", -1).limit(100))
    return docs


@api_router.get("/plans/{plan_id}", response_model=SavedPlan)
def get_plan(plan_id: str):
    doc = _db().travel_plans.find_one({"id": plan_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Plan not found")
    return doc


# ─── App wiring ──────────────────────────────────────────────────────────────
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
