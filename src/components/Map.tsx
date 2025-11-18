import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { RouteStats } from '../utils/gpx';

interface MapProps {
  stats: RouteStats;
}

export const Map: React.FC<MapProps> = ({ stats }) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [is3D, setIs3D] = useState(false);
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  useEffect(() => {
    if (map.current) return;
    if (!mapContainer.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        sources: {
          'osm': {
            type: 'raster',
            tiles: ['https://a.tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '&copy; OpenStreetMap Contributors',
            maxzoom: 19
          }
        },
        layers: [
          {
            id: 'osm',
            type: 'raster',
            source: 'osm'
          }
        ]
      },
      center: [0, 0],
      zoom: 1,
      pitch: 0,
      bearing: 0,
    });

    map.current.addControl(new maplibregl.NavigationControl({
      visualizePitch: true,
      showZoom: true,
      showCompass: true
    }));

    map.current.on('load', () => {
      setIsMapLoaded(true);
      // Add terrain source (using MapLibre demo terrain if available or placeholder)
      // Note: For real 3D terrain, you typically need a provider like MapTiler
      if (map.current?.getSource('terrain')) return;

      map.current?.addSource('terrain', {
        type: 'raster-dem',
        tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
        encoding: 'terrarium',
        tileSize: 256,
        maxzoom: 15
      });
      map.current?.setTerrain({ source: 'terrain', exaggeration: 1.0 });
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current || !isMapLoaded) return;
    if (!stats.geoJson) return;

    try {
      const mapInstance = map.current;

      if (mapInstance.getSource('route')) {
        (mapInstance.getSource('route') as maplibregl.GeoJSONSource).setData(stats.geoJson2D);
        (mapInstance.getSource('wall') as maplibregl.GeoJSONSource).setData(stats.wallGeoJson);
      } else {
        mapInstance.addSource('route', {
          type: 'geojson',
          data: stats.geoJson2D
        });

        mapInstance.addSource('wall', {
          type: 'geojson',
          data: stats.wallGeoJson
        });

        // Add wall layer first so line is on top
        mapInstance.addLayer({
          id: 'route-wall',
          type: 'fill-extrusion',
          source: 'wall',
          layout: {
            visibility: 'none' // Hidden by default, shown in 3D mode
          },
          paint: {
            'fill-extrusion-color': [
              'interpolate',
              ['linear'],
              ['get', 'gradient'],
              -10, '#0000ff',
              0, '#00ff00',
              5, '#ffff00',
              10, '#ff0000',
              20, '#800000'
            ],
            'fill-extrusion-height': ['get', 'height'],
            'fill-extrusion-base': 0,
            'fill-extrusion-opacity': 0.9
          }
        });

        mapInstance.addLayer({
          id: 'route-line',
          type: 'line',
          source: 'route',
          layout: {
            'line-join': 'round',
            'line-cap': 'round'
          },
          paint: {
            'line-width': 4,
            'line-color': [
              'interpolate',
              ['linear'],
              ['get', 'gradient'],
              -10, '#0000ff', // Downhill (Blue)
              0, '#00ff00',   // Flat (Green)
              5, '#ffff00',   // Moderate (Yellow)
              10, '#ff0000',  // Steep (Red)
              20, '#800000'   // Extreme (Dark Red)
            ]
          }
        });
      }

      // Fit bounds
      const bounds = new maplibregl.LngLatBounds();
      stats.points.forEach(p => bounds.extend([p.lon, p.lat]));
      mapInstance.fitBounds(bounds, { padding: 50 });
    } catch (error) {
      console.error("Error updating map:", error);
    }

  }, [stats, isMapLoaded]);

  const toggle3D = () => {
    if (!map.current) return;
    const newIs3D = !is3D;
    setIs3D(newIs3D);

    if (newIs3D) {
      map.current.easeTo({
        pitch: 60,
        bearing: 45,
        duration: 1000
      });
      map.current.setLayoutProperty('route-wall', 'visibility', 'visible');
    } else {
      map.current.easeTo({
        pitch: 0,
        bearing: 0,
        duration: 1000
      });
      map.current.setLayoutProperty('route-wall', 'visibility', 'none');
    }
  };

  return (
    <div className="relative w-full h-[600px] rounded-xl overflow-hidden shadow-lg border border-gray-200">
      <div ref={mapContainer} className="w-full h-full" />
      <button
        onClick={toggle3D}
        className="absolute top-4 right-4 bg-white px-4 py-2 rounded-md shadow-md font-medium text-gray-700 hover:bg-gray-50 z-10"
      >
        {is3D ? '2D View' : '3D View'}
      </button>
    </div>
  );
};
