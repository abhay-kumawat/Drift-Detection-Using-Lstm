# Deployment Guide (Split Deployment)

Since the backend uses TensorFlow, it must be deployed on a service that supports large container images, like **Render**. The frontend will stay on **Netlify**.

## 1. Backend Deployment (Render)

1.  **Push** this repository to GitHub.
2.  Go to [Render Dashboard](https://dashboard.render.com/).
3.  Click **New +** -> **Web Service**.
4.  Connect your GitHub repository.
5.  **Settings**:
    -   **Root Directory**: `backend`
    -   **Runtime**: Python 3
    -   **Build Command**: `pip install -r requirements.txt`
    -   **Start Command**: `gunicorn -w 2 -k uvicorn.workers.UvicornWorker server:app`
6.  **Environment Variables**:
    -   `MONGO_URL`: Your MongoDB connection string.
    -   `DB_NAME`: Your database name.
    -   `CORS_ORIGINS`: `*` (or your Netlify URL).
7.  Click **Create Web Service**.
8.  **Copy the Backend URL** (e.g., `https://your-app.onrender.com`).

## 2. Frontend Re-Configuration (Netlify)

1.  Go to your [Netlify Dashboard](https://app.netlify.com/).
2.  Select your site.
3.  Go to **Site configuration** -> **Environment variables**.
4.  Edit `REACT_APP_BACKEND_URL`:
    -   **Change it from `/api` to your Render Backend URL** (e.g., `https://your-app.onrender.com`).
    -   *Important*: Do not add a trailing slash `/`.
5.  **Trigger a new deploy**:
    -   Go to **Deploys** -> **Trigger deploy**.
