# AI Travel Planner

A magazine-style AI trip planner. Pick a destination, dates, and food preferences; get a full day-by-day journal with flights, must-visit places, and a map.

**Stack**: React 19 (CRA + craco) · FastAPI (Vercel Python serverless) · MongoDB Atlas · Groq (LLaMA) · Unsplash · OpenStreetMap (Google Maps optional)

---

## Folder layout

```
.
├── api/                          # Vercel Python serverless function
│   ├── index.py                  #   FastAPI app — exposes /api/*
│   └── requirements.txt
├── frontend/                     # CRA + Tailwind + shadcn/ui
│   ├── package.json
│   ├── public/
│   └── src/
│       ├── App.js
│       ├── lib/api.js            # axios client (same-origin /api)
│       ├── pages/{Landing,Planner,Results}.jsx
│       └── components/{PlaceCard,FlightCard,ItineraryDay,MapView}.jsx
├── backend/                      # ⚠️  Used only for local dev
│   └── server.py                 #   (Vercel ignores this — uses /api/index.py)
├── vercel.json                   # build + rewrites
├── .env.example
└── README.md
```

> **Why two backends?** The local dev server runs `backend/server.py` under uvicorn.
> Vercel can't run long-running Python servers, so deployment uses `api/index.py`
> as a serverless function. The two files implement the same API.

---

## Run locally in VS Code

### Prerequisites
- Node 18+ and Yarn
- Python 3.11+
- A MongoDB instance — easiest is a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Clone, install, and configure
```bash
git clone <YOUR_REPO_URL>
cd <YOUR_REPO>

# Frontend
cd frontend && yarn install && cd ..

# Backend (used locally for dev only)
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cd ..
```

Copy env file and fill in values:
```bash
cp .env.example backend/.env
cp .env.example frontend/.env   # only REACT_APP_* vars used here
```

In `backend/.env`, at minimum set:
```
MONGO_URL=mongodb+srv://...      # your Atlas URI
DB_NAME=travel_planner
GROQ_API_KEY=gsk_...             # https://console.groq.com (free)
```

In `frontend/.env`:
```
REACT_APP_BACKEND_URL=http://localhost:8001
```

### 2. Start both servers
```bash
# Terminal 1 — backend
cd backend && source .venv/bin/activate
uvicorn server:app --reload --port 8001

# Terminal 2 — frontend
cd frontend && yarn start
```

Open http://localhost:3000.

---

## Deploy to Vercel (single project)

### Step 1 — MongoDB Atlas (free tier)
1. Create an account at https://www.mongodb.com/atlas
2. Create a free **M0** cluster (any region close to your users)
3. Database Access → add a user (username + password)
4. Network Access → "Allow access from anywhere" (`0.0.0.0/0`) so Vercel functions can reach it
5. Connect → "Drivers" → copy the connection string. It looks like:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`

### Step 2 — Get a Groq key
- Sign up at https://console.groq.com → API Keys → Create. Copy `gsk_...`.

### Step 3 — Push to GitHub
```bash
git init
git add .
git commit -m "AI travel planner"
git remote add origin <YOUR_REPO>
git push -u origin main
```

### Step 4 — Import to Vercel
1. https://vercel.com/new → pick your repo
2. **Framework Preset**: leave as **Other** (Vercel will read `vercel.json`)
3. **Root Directory**: leave blank (the project root has `vercel.json`)
4. **Build Command**: leave blank — `vercel.json` already sets `cd frontend && yarn install && yarn build`
5. **Output Directory**: leave blank — `vercel.json` sets `frontend/build`
6. **Environment Variables** (click "Add"):
   - `MONGO_URL` = your Atlas URI
   - `DB_NAME` = `travel_planner`
   - `GROQ_API_KEY` = `gsk_...`
   - `GROQ_MODEL` = `llama-3.3-70b-versatile` *(optional)*
   - `UNSPLASH_ACCESS_KEY` = *(optional, leave blank for fallback)*
   - `REACT_APP_BACKEND_URL` = leave **empty** (frontend uses same-origin `/api`)
7. Click **Deploy**.

After ~2 minutes you'll have a live URL like `https://your-app.vercel.app`.

### Step 5 — Verify
- `https://your-app.vercel.app/` → landing page
- `https://your-app.vercel.app/api/` → `{"app":"ai-travel-planner","ok":true,"runtime":"vercel"}`
- Click **Start planning** → fill the 3 steps → **Generate my journey**

---

## Common Vercel issues & fixes

| Error | Fix |
|---|---|
| *"No Next.js version detected"* | You're not on this commit. Pull latest `vercel.json` — it sets `framework: null`. |
| *FUNCTION_INVOCATION_TIMEOUT* | Groq generation taking >60s. Lower `n_days` or upgrade to Vercel Pro (300s). |
| *MONGO_URL not configured* | Add the env var in Vercel **Project → Settings → Environment Variables**, then redeploy. |
| API returns 503 with "GROQ_API_KEY not configured" | Add `GROQ_API_KEY` and redeploy. |
| Frontend shows blank page | Open DevTools → Network. Check `/api/` returns 200. If 404, your `vercel.json` rewrites didn't apply — confirm the file is in the repo root. |

---

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/` | Health check |
| GET | `/api/destinations/suggest?q=` | Curated destination suggestions |
| POST | `/api/plan` | Generate AI day-by-day itinerary (Groq) |
| POST | `/api/flights/search` | Flight options (AI + mock fallback) |
| POST | `/api/place-image` | Place image (Unsplash) |
| POST | `/api/plans` | Persist a plan, returns `{id}` |
| GET | `/api/plans` | List saved plans |
| GET | `/api/plans/{id}` | Fetch a saved plan (powers `/results/:id` share links) |

---

## License
MIT — do whatever you want.
