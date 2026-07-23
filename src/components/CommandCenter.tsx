"use client";

import React from "react";
import TopBar from "./TopBar";
import LeftPanel from "./LeftPanel";
import RightPanel from "./RightPanel";
import BottomPanel from "./BottomPanel";
import MapDeck from "./MapDeck";
import FeedbackOverlay from "./FeedbackOverlay";
import { useShips } from "../hooks/useShips";
import { useWeather } from "../hooks/useWeather";
import { useNews } from "../hooks/useNews";
import { useOilPrices } from "../hooks/useOilPrices";
import { useEconomicData } from "../hooks/useEconomicData";
import { useLodestarStore } from "../store/useLodestarStore";
import { X, Ship, Anchor, Compass } from "lucide-react";

export default function CommandCenter() {
  // Trigger all real-time feeds
  useShips();
  const weather = useWeather(26.56, 56.25);
  const news = useNews();
  const prices = useOilPrices();
  const economic = useEconomicData();

  const selectedVesselMmsi = useLodestarStore((state) => state.selectedVesselMmsi);
  const setSelectedVesselMmsi = useLodestarStore((state) => state.setSelectedVesselMmsi);
  const vesselsMap = useLodestarStore((state) => state.vessels);
  const selectedVessel = selectedVesselMmsi ? vesselsMap[selectedVesselMmsi] : null;
  const riskScore = useLodestarStore((state) => state.riskScore);

  // Aggregate loading and error states
  const globalLoading = weather.isLoading && news.isLoading && prices.isLoading && economic.isLoading;
  const globalError = weather.isError || news.isError || prices.isError || economic.isError;

  return (
    <div className="w-screen h-screen flex flex-col bg-space-black text-white relative overflow-hidden select-none">
      {/* Background Alert vignette if risk level is critical */}
      {riskScore > 60 && (
        <div className="alert-vignette" />
      )}

      {/* Loading & error widgets */}
      <FeedbackOverlay isLoading={globalLoading} hasErrors={globalError} />

      {/* Top Header Bar */}
      <TopBar />

      {/* Main Core Area */}
      <div className="flex-1 flex w-full relative min-h-0">
        {/* Left Side Control Panel */}
        <LeftPanel />

        {/* Center Map Visualizer */}
        <main className="flex-1 relative h-full min-w-0">
          <div className="absolute inset-0 z-0">
            <MapDeck />
          </div>

          {/* Floating Selected Vessel Context HUD */}
          {selectedVessel && (
            <div className="absolute bottom-4 left-4 z-40 glass-panel-warning w-72 p-3.5 rounded-lg border border-warning-amber/30 text-white font-mono text-[10px] space-y-3 pointer-events-auto">
              <div className="flex items-center justify-between border-b border-warning-amber/20 pb-1.5">
                <div className="flex items-center space-x-1.5">
                  <Ship className="w-4 h-4 text-warning-amber" />
                  <span className="font-bold text-white tracking-wider uppercase">{selectedVessel.name}</span>
                </div>
                <button
                  onClick={() => setSelectedVesselMmsi(null)}
                  className="text-cool-slate hover:text-white p-0.5 rounded transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-cool-slate block text-[8px]">MMSI NUMBER</span>
                  <span className="text-white font-bold">{selectedVessel.mmsi}</span>
                </div>
                <div>
                  <span className="text-cool-slate block text-[8px]">VESSEL HEADING</span>
                  <span className="text-white font-bold flex items-center">
                    <Compass className="w-3.5 h-3.5 mr-1 text-warning-amber" style={{ transform: `rotate(${selectedVessel.heading}deg)` }} />
                    {selectedVessel.heading}°
                  </span>
                </div>
                <div>
                  <span className="text-cool-slate block text-[8px]">CRUDE GRADE</span>
                  <span className="text-warning-amber font-bold truncate max-w-[110px] block">{selectedVessel.grade}</span>
                </div>
                <div>
                  <span className="text-cool-slate block text-[8px]">CARGO LOAD</span>
                  <span className="text-white font-bold">{selectedVessel.cargoVolume.toLocaleString()} bbls</span>
                </div>
                <div className="col-span-2">
                  <span className="text-cool-slate block text-[8px]">PORT DESTINATION</span>
                  <span className="text-white font-bold flex items-center">
                    <Anchor className="w-3.5 h-3.5 mr-1.5 text-sky-400" />
                    {selectedVessel.destination}
                  </span>
                </div>
              </div>

              {selectedVessel.sanctioned && (
                <div className="bg-alert-red/20 border border-alert-red/30 p-2 rounded text-alert-red font-bold text-[9px] text-center animate-pulse">
                  * SANCTIONED VESSEL DETECTED *
                </div>
              )}
            </div>
          )}
        </main>

        {/* Right Side Intelligence Panel */}
        <RightPanel />
      </div>

      {/* Bottom Timeline & Sliders Panel */}
      <BottomPanel />
    </div>
  );
}
