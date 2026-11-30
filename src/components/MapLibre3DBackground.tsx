import React, { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapLibre3DBackgroundProps {
  theme: 'dark' | 'light';
}

export const MapLibre3DBackground: React.FC<MapLibre3DBackgroundProps> = ({ theme }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: maplibregl.Map | null = null;
    let rafId = 0;
    let destroyed = false;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    try {
      map = new maplibregl.Map({
        container,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: [107.6191, -6.9175], // Bandung, Jawa Barat
        zoom: 15.5,
        pitch: 60,
        bearing: -24,
        interactive: false,
        attributionControl: false,
      });

      map.on('error', () => {
        // Ignore transient tile network errors; CSS dark slate backdrop remains active
      });

      map.on('style.load', () => {
        if (!map || destroyed) return;
        try {
          const style = map.getStyle();
          const layers = style?.layers || [];

          // Find building source/source-layer dynamically from OpenFreeMap Liberty style
          let buildingSource = 'openmaptiles';
          let buildingSourceLayer = 'building';
          let has3dLayer = false;

          for (const layer of layers) {
            if (layer.id.includes('building') && layer.type === 'fill-extrusion') {
              has3dLayer = true;
            }
            if (
              'source' in layer &&
              'source-layer' in layer &&
              layer['source-layer'] === 'building' &&
              typeof layer.source === 'string'
            ) {
              buildingSource = layer.source;
              buildingSourceLayer = 'building';
            }
          }

          if (!has3dLayer && map.getSource(buildingSource)) {
            const labelLayerId = layers.find(
              (l: maplibregl.LayerSpecification) =>
                l.type === 'symbol' && l.layout && 'text-field' in l.layout
            )?.id;

            map.addLayer(
              {
                id: 'metaverse-3d-buildings',
                source: buildingSource,
                'source-layer': buildingSourceLayer,
                type: 'fill-extrusion',
                minzoom: 14,
                paint: {
                  'fill-extrusion-color': [
                    'interpolate',
                    ['linear'],
                    ['coalesce', ['get', 'render_height'], 12],
                    0,
                    '#334155',
                    40,
                    '#475569',
                    100,
                    '#64748B',
                  ],
                  'fill-extrusion-height': [
                    'coalesce',
                    ['get', 'render_height'],
                    ['get', 'height'],
                    14,
                  ],
                  'fill-extrusion-base': [
                    'coalesce',
                    ['get', 'render_min_height'],
                    ['get', 'min_height'],
                    0,
                  ],
                  'fill-extrusion-opacity': 0.85,
                },
              },
              labelLayerId
            );
          }
        } catch {
          // Safe fallback if style structure differs
        }
      });

      if (!prefersReducedMotion) {
        let lastTime = performance.now();
        let currentBearing = -24;

        const animateOrbit = (now: number) => {
          if (destroyed || !map) return;
          const dt = Math.min(0.1, (now - lastTime) / 1000);
          lastTime = now;
          currentBearing = (currentBearing + dt * 4.2) % 360;
          map.setBearing(currentBearing);
          rafId = requestAnimationFrame(animateOrbit);
        };
        rafId = requestAnimationFrame(animateOrbit);
      }
    } catch {
      // Headless / WebGL-disabled environment graceful fallback
    }

    return () => {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (map) {
        try {
          map.remove();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 overflow-hidden bg-slate-950 pointer-events-none select-none">
      {/* Live MapLibre 3D Canvas */}
      <div
        ref={containerRef}
        className={`w-full h-full transition-all duration-500 ${
          theme === 'dark' ? 'brightness-75 contrast-110' : 'brightness-90 saturate-95'
        }`}
      />

      {/* Cinematic Dark Slate Gray Translucent Vignette Overlay */}
      <div
        className={`absolute inset-0 transition-colors duration-300 ${
          theme === 'dark'
            ? 'bg-gradient-to-b from-slate-950/80 via-slate-900/55 to-slate-950/90'
            : 'bg-gradient-to-b from-slate-900/70 via-slate-900/45 to-slate-950/80'
        }`}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(15, 23, 42, 0.15) 0%, rgba(2, 6, 23, 0.78) 100%)',
        }}
      />
    </div>
  );
};
