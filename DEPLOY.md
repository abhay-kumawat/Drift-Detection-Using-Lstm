# Deployment Guide (Netlify Only)

This project is configured for a complete deployment on **Netlify** (Frontend + Backend).

> **Warning**: The backend uses TensorFlow, which creates a very large deployment package. Netlify Functions have a size limit (50MB zipped). If the deployment fails due to size, you will need to revert to the Split Deployment strategy (Render + Netlify).

## Deployment Steps

1.  **Push to GitHub**
    -   Ensure all your changes are committed and pushed to your GitHub repository.

2.  **Netlify Setup**
    -   Login to [Netlify](https://app.netlify.com/).
    -   Click **Add new site** -> **Import an existing project**.
    -   Connect to GitHub and select this repository.

3.  **Configure Build Settings**
    -   **Base directory**: `frontend`
    -   **Build command**: `npm install && npm run build`
    -   **Publish directory**: `build`
    -   **Functions directory**: `../backend` (This should be auto-detected from `netlify.toml`).

4.  **Environment Variables**
    -   Click **Add environment variable**.
    -   `MONGO_URL`: Your MongoDB connection string.
    -   `DB_NAME`: Your database name.
    -   `CORS_ORIGINS`: `*` (or your Netlify URL).
    -   `REACT_APP_BACKEND_URL`: Leave this **empty** or set to `/api` (since the backend is on the same domain now).

5.  **Deploy**
    -   Click **Deploy site**.
    -   Watch the "Building" logs. If it says "Function size prohibited" or similar, the package is too big.
