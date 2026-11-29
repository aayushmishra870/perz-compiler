// Vite configuration file for the React + Tailwind CSS frontend
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Enable React fast refresh and Tailwind CSS v4 plugin
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Proxy /api requests during local development to the Express backend on port 5000
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
