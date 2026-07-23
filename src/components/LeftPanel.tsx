"use client";

import React, { useEffect, useState } from "react";
import { useLodestarStore } from "../store/useLodestarStore";
import { Layers, Eye, EyeOff, Wind, Compass, Sun, ShieldAlert, Navigation, Activity } from "lucide-react";
import axios from "axios";

export default function LeftPanel() {
  const activeLayers = useLodestarStore((state) => state.activeLayers);
  const toggleLayer = useLodestarStore((state) => state.toggleLayer);
  const routeOptimizationActive = useLodestarStore((state) => state.routeOptimizationActive);
  const setRouteOptimizationActive = useLodestarStore((state) => state.setRouteOptimizationActive);
  const trafficSimulationActive = useLodestarStore((state) => state.trafficSimulationActive);
  const setTrafficSimulationActive = useLodestarStore((state) => state.setTrafficSimulationActive);

  // Sea State metrics fetched from Copernicus Marine API via local state
  const [copernicusData, setCopernicusData] = useState<any>(null);
  const weather = useLodestarStore((state) => state.weather);

  useEffect(() => {
    const fetchConditions = async () => {
      try {
        const res = await axios.get("http://localhost:8000/api/route/conditions");
        setCopernicusData(res.data);
      } catch (e) {
        // Fallback
        setCopernicusData({
          current_speed_knots: 1.25,
          wave_height_meters: 1.8,
          sea_temp_celsius: 29.1,
          source: "Copernicus Model Fallback"
        });
      }
    };
    fetchConditions();
    const interval = setInterval(fetchConditions, 12000);
    return () => clearInterval(interval);
  }, []);

  const layersList = [
    { key: "ais" as const, label: "Live AIS Vessels" },
    { key: "corridors" as const, label: "Shipping Corridors" },
    { key: "weather" as const, label: "Weather Radar" },
    { key: "military" as const, label: "Military Boundaries" },
    { key: "refineries" as const, label: "Port Refineries" },
    { key: "spr" as const, label: "SPR Reservoirs" },
    { key: "riskZones" as const, label: "Risk Hotspots" },
    { key: "heatmaps" as const, label: "Density Heatmap" },
    { key: "oceanCurrents" as const, label: "Tidal Ocean Currents" },
  ];

  return (
    <aside className="glass-panel w-72 h-[calc(100vh-5rem)] flex flex-col p-4 space-y-4 z-40 pointer-events-auto select-none overflow-y-auto">
      {/* Section 1: Map Layers */}
      <div>
        <div className="flex items-center space-x-2 border-b border-white/10 pb-2 mb-2.5">
          <Layers className="w-4 h-4 text-[#00F0FF]" />
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white">Geospatial Layers</span>
        </div>
        
        <div className="space-y-1">
          {layersList.map((layer) => {
            const isActive = activeLayers[layer.key];
            return (
              <button
                key={layer.key}
                onClick={() => toggleLayer(layer.key)}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-left text-[10px] font-mono transition-all ${
                  isActive
                    ? "bg-[#00F0FF]/10 text-[#00F0FF] border border-[#00F0FF]/25"
                    : "bg-transparent text-[#8899A6] hover:text-white border border-transparent"
                }`}
              >
                <span>{layer.label}</span>
                {isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 2: AI Routing Controls */}
      <div>
        <div className="flex items-center space-x-2 border-b border-white/10 pb-2 mb-2.5">
          <Navigation className="w-4 h-4 text-[#00F0FF]" />
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white">AI Routing Engine</span>
        </div>

        <div className="space-y-1.5">
          <button
            onClick={() => setRouteOptimizationActive(!routeOptimizationActive)}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded text-left text-[10px] font-mono border transition-all ${
              routeOptimizationActive
                ? "bg-[#00FF66]/10 text-[#00FF66] border-[#00FF66]/30"
                : "bg-transparent text-[#8899A6] border-white/10 hover:border-white/20"
            }`}
          >
            <span>AI Avoidance Rerouting</span>
            <span className={`w-1.5 h-1.5 rounded-full ${routeOptimizationActive ? "bg-[#00FF66] animate-pulse" : "bg-[#8899A6]"}`} />
          </button>

          <button
            onClick={() => setTrafficSimulationActive(!trafficSimulationActive)}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded text-left text-[10px] font-mono border transition-all ${
              trafficSimulationActive
                ? "bg-[#FFB800]/10 text-[#FFB800] border-[#FFB800]/30"
                : "bg-transparent text-[#8899A6] border-white/10 hover:border-white/20"
            }`}
          >
            <span>Predictive Traffic Simulation</span>
            <span className={`w-1.5 h-1.5 rounded-full ${trafficSimulationActive ? "bg-[#FFB800] animate-pulse" : "bg-[#8899A6]"}`} />
          </button>
        </div>
      </div>

      {/* Section 3: Oceanographic & Weather Telemetry */}
      <div className="flex-1 flex flex-col justify-end">
        <div className="flex items-center space-x-2 border-b border-white/10 pb-2 mb-2.5">
          <Wind className="w-4 h-4 text-[#00F0FF]" />
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white">Chokepoint Telemetry</span>
        </div>

        <div className="bg-[#0C1622]/40 border border-white/10 rounded-lg p-2.5 space-y-2.5">
          {/* Temperature and storm alert */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sun className="w-4 h-4 text-[#FFB800] animate-spin" style={{ animationDuration: "16s" }} />
              <span className="text-sm font-mono font-bold text-white">{weather.temperature.toFixed(1)}°C</span>
            </div>
            {weather.windSpeed > 22 ? (
              <div className="flex items-center text-[9px] font-mono text-[#FFB800] border border-[#FFB800]/20 bg-[#FFB800]/5 px-1.5 py-0.5 rounded">
                <ShieldAlert className="w-3 h-3 mr-1 animate-pulse" />
                <span>ROUGH SEAS</span>
              </div>
            ) : (
              <span className="text-[8px] font-mono text-emerald-400">FAVORABLE SEA STATE</span>
            )}
          </div>

          {/* Grid stats */}
          <div className="grid grid-cols-2 gap-2 text-[9px] font-mono">
            <div className="bg-space-black/50 p-2 rounded border border-white/5">
              <span className="text-[#8899A6] block text-[8px]">WIND VELOCITY</span>
              <span className="text-white font-bold">{weather.windSpeed.toFixed(1)} kts</span>
            </div>
            
            <div className="bg-space-black/50 p-2 rounded border border-white/5">
              <span className="text-[#8899A6] block text-[8px]">WIND BEARING</span>
              <div className="flex items-center text-white font-bold">
                <Compass className="w-3.5 h-3.5 mr-1 text-[#00F0FF]" style={{ transform: `rotate(${weather.windDirection}deg)` }} />
                <span>{weather.windDirection}°</span>
              </div>
            </div>

            <div className="bg-space-black/50 p-2 rounded border border-white/5">
              <span className="text-[#8899A6] block text-[8px]">COPERNICUS CURRENTS</span>
              <span className="text-[#00F0FF] font-bold">
                {copernicusData ? `${copernicusData.current_speed_knots} kts` : "1.2 kts"}
              </span>
            </div>

            <div className="bg-space-black/50 p-2 rounded border border-white/5">
              <span className="text-[#8899A6] block text-[8px]">COPERNICUS WAVES</span>
              <span className="text-[#00FF66] font-bold">
                {copernicusData ? `${copernicusData.wave_height_meters}m` : "1.8m"}
              </span>
            </div>
          </div>

          <div className="text-[7px] font-mono text-[#8899A6] text-right">
            COPERNICUS REFRESHED: {new Date(weather.lastUpdated).toLocaleTimeString()}
          </div>
        </div>
      </div>
    </aside>
  );
}
