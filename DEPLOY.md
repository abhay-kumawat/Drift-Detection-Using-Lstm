# Deployment Guide

This project is configured for a split deployment:
- **Frontend** (React) -> **Netlify**
- **Backend** (FastAPI/TensorFlow) -> **Render**

## 1. Backend Deployment (Render)

The backend uses TensorFlow, which is too large for standard Netlify Functions.

1.  Push this repository to GitHub.
2.  Go to [Render Dashboard](https://dashboard.render.com/).
3.  Click **New +** -> **Web Service**.
4.  Connect your GitHub repository.
5.  **Settings**:
    -   **Root Directory**: `backend`
    -   **Runtime**: Python 3
    -   **Build Command**: `pip install -r requirements.txt`
    -   **Start Command**: `gunicorn -w 2 -k uvicorn.workers.UvicornWorker server:app`
6.  **Environment Variables**:
    -   Add `MONGO_URL`: Your MongoDB connection string.
    -   Add `DB_NAME`: Your database name.
    -   Add `CORS_ORIGINS`: `*` (or your Netlify URL once you have it).
    -   *Note: Using `*` allows universal access, which is easier for initial setup.*
7.  Click **Create Web Service**.
8.  **Copy the Backend URL** (e.g., `https://your-app.onrender.com`).

## 2. Frontend Deployment (Netlify)

1.  Login to [Netlify](https://app.netlify.com/).
2.  Click **Add new site** -> **Import an existing project**.
3.  Connect to GitHub and select this repository.
4.  **Build Settings** (Should be auto-detected from `netlify.toml`):
    -   **Base directory**: `frontend`
    -   **Build command**: `npm install && npm run build`
    -   **Publish directory**: `build`
5.  **Environment Variables**:
    -   Click **Add environment variable**.
    -   Key: `REACT_APP_BACKEND_URL`
    -   Value: Your **Render Backend URL** (e.g., `https://your-app.onrender.com`).
    *Important: Do not add a trailing slash `/` to the URL.*
6.  Click **Deploy site**.

## Reduced Deployment (Alternative)
If you only want to deploy the frontend (and the backend is already running locally or elsewhere), you just need to set the `REACT_APP_BACKEND_URL` to point to it.
