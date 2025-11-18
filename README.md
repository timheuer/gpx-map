# GPX Visualizer

A React application to visualize GPX files with 3D terrain and gradient analysis.

## Features

- **GPX Import**: Drag and drop GPX files.
- **Route Analysis**: View distance, elevation gain/loss, and max elevation.
- **Elevation Profile**: Interactive chart of the route's elevation.
- **3D Map**: Visualize the route on a 3D map with gradient coloring (Green = Flat, Red = Steep).

## Tech Stack

- React + Vite
- TypeScript
- Tailwind CSS
- MapLibre GL JS
- Recharts
- Lucide React

## Getting Started

1.  Install dependencies:
    ```bash
    npm install
    ```

2.  Start the development server:
    ```bash
    npm run dev
    ```

3.  Open [http://localhost:5173](http://localhost:5173) in your browser.

## Note on 3D Terrain

The current implementation uses MapLibre's demo style. For production-grade 3D terrain, you should configure a provider like MapTiler in `src/components/Map.tsx`.
