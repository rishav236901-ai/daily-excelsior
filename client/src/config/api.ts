// API Configuration
// Backend URL - change this to your Render backend URL after deployment
const isDevelopment = import.meta.env.DEV;

export const API_BASE_URL = isDevelopment 
  ? '/api'  // Uses Vite proxy in development
  : 'https://daily-excelsior-backend.onrender.com/api'; // REPLACE_WITH_YOUR_RENDER_URL

// Update this after deploying backend:
// 1. Deploy backend to Render
// 2. Copy the Render URL (e.g., https://daily-excelsior-backend.onrender.com)
// 3. Replace above URL and redeploy frontend
