# Deploy DriftDetect on Render (Blueprint)

This guide walks through deploying **DriftDetect** on [Render](https://render.com) using the `render.yaml` Blueprint.

---

## Prerequisites

- [Render](https://render.com) account
- [GitHub](https://github.com) repo with this project
- **MongoDB Atlas** (or any MongoDB) — connection string ready

---

## 1. Push the project to GitHub

```bash
git add .
git commit -m "chore: prepare for Render deployment"
git push origin main
```

(Use `master` if your default branch is `master`.)

---

## 2. Create a Blueprint on Render

1. Go to [Render Dashboard](https://dashboard.render.com) → **New** → **Blueprint**.
2. Connect your **GitHub** account if needed.
3. Select the **repository** that contains this project.
4. Render will detect `render.yaml` in the root. Confirm and click **Apply**.

---

## 3. Configure environment variables

### Backend: `drift-detection-backend`

In **Environment**, ensure:

| Key           | Value / Action                                                                 |
|---------------|---------------------------------------------------------------------------------|
| `MONGO_URL`   | Your MongoDB connection string (e.g. `mongodb+srv://user:pass@cluster.mongodb.net/`). Prefer **Secret** for production. |
| `DB_NAME`     | `drift_db` (or your DB name) — already in `render.yaml`                        |
| `CORS_ORIGINS`| `*` or your frontend URL, e.g. `https://drift-detection-frontend.onrender.com`  |
| `PORT`        | Set by Render automatically — do not override                                  |

### Frontend: `drift-detection-frontend`

| Key                     | Value / Action                                                                 |
|-------------------------|---------------------------------------------------------------------------------|
| `REACT_APP_BACKEND_URL` | Set in `render.yaml` to `https://drift-detection-backend.onrender.com`. If your backend has a different URL (e.g. with a suffix), set it in the Dashboard and **rebuild** the frontend. |

**Note:** Render’s `fromService` does not support a public `url` property for static builds, so the backend URL is set explicitly. Update it in the Dashboard if your backend URL differs.

---

## 4. Deploy

1. Click **Apply** in the Blueprint view.
2. Render will:
   - Build and deploy **drift-detection-backend** (Python)
   - Build and deploy **drift-detection-frontend** (static)

3. **Build time**: The backend installs TensorFlow and can take **5–15 minutes**. If it times out, increase **Build max duration** in the service **Settings** or use a lighter `requirements.txt` for the free tier.

---

## 5. URLs after deploy

- **Backend**: `https://drift-detection-backend.onrender.com`
- **Frontend**: `https://drift-detection-frontend.onrender.com` (or the custom URL you set)

Check:

- Backend: `https://drift-detection-backend.onrender.com/api/health`
- Frontend: open the frontend URL and use **View Dashboard** or **Prediction Tool**.

---

## 6. `render.yaml` overview

| Service   | Type    | Build / Start |
|-----------|---------|----------------|
| Backend   | `web` (Python) | `cd backend && pip install -r requirements.txt` → `gunicorn -w 2 -k uvicorn.workers.UvicornWorker server:app -b 0.0.0.0:$PORT` |
| Frontend  | `web` (static) | `cd frontend && npm install && npm run build` → `staticPublishPath: frontend/build` |

- Backend listens on `$PORT` via `-b 0.0.0.0:$PORT`.
- Frontend uses an SPA rewrite: `/*` → `/index.html`.

---

## 7. Common issues

| Issue | What to do |
|-------|------------|
| Backend build timeout | Increase **Build max duration** (e.g. 600s) or remove/swap TensorFlow on free tier. |
| `MONGO_URL` / DB errors | Check `MONGO_URL` and `DB_NAME`; ensure the MongoDB user can read/write and the IP is allowed (e.g. `0.0.0.0/0` for Atlas). |
| Frontend calls `localhost` | Ensure `REACT_APP_BACKEND_URL` is set from the backend service or manually to the deployed backend URL. Rebuild the frontend after changing it. |
| 502 / App failed to start | Check **Logs** for the backend. Typical: missing `MONGO_URL` or bind/port. |

---

## 8. Security (production)

- Set `MONGO_URL` as a **Secret** in Render.
- Restrict `CORS_ORIGINS` to your frontend URL(s).
- Use a strong MongoDB user and avoid committing credentials.

---

## 9. Local development

```bash
# Backend
cd backend && pip install -r requirements.txt
cp .env.example .env   # fill MONGO_URL, DB_NAME, CORS_ORIGINS
uvicorn server:app --reload --port 8000

# Frontend
cd frontend && npm install
# set REACT_APP_BACKEND_URL=http://localhost:8000 in .env or .env.local
npm start
```

---

## 10. Links

- [Render Blueprint spec](https://render.com/docs/blueprint-spec)
- [Render Python / static services](https://render.com/docs)
