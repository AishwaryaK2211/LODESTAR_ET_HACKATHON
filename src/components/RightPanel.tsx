"use client";

import React from "react";
import { useLodestarStore } from "../store/useLodestarStore";
import { ShieldAlert, Ship, Clock, DollarSign, BrainCircuit, Activity, AlertTriangle, HelpCircle } from "lucide-react";
import { useNews, useGdelt } from "../hooks/useNews";

export default function RightPanel() {
  const riskScore = useLodestarStore((state) => state.riskScore);
  const riskBreakdown = useLodestarStore((state) => state.riskBreakdown);
  const rerouteOptions = useLodestarStore((state) => state.rerouteOptions);
  const selectedVesselMmsi = useLodestarStore((state) => state.selectedVesselMmsi);
  const vesselsMap = useLodestarStore((state) => state.vessels);
  const selectedVessel = selectedVesselMmsi ? vesselsMap[selectedVesselMmsi] : null;

  // Agent State Objects
  const geopoliticalRiskAgent = useLodestarStore((state) => state.geopoliticalRiskAgent);
  const digitalTwinAgent = useLodestarStore((state) => state.digitalTwinAgent);

  const { data: newsData } = useNews();
  const { data: gdeltData } = useGdelt();
  const combinedNews = [...(newsData || []), ...(gdeltData || [])].slice(0, 3);

  let riskColor = "text-[#00F0FF] border-[#00F0FF]/25 bg-[#00F0FF]/5";
  if (riskScore > 60) {
    riskColor = "text-[#FF3B30] border-[#FF3B30]/25 bg-[#FF3B30]/5";
  } else if (riskScore > 40) {
    riskColor = "text-[#FFB800] border-[#FFB800]/25 bg-[#FFB800]/5";
  }

  return (
    <aside className="glass-panel w-96 h-[calc(100vh-5rem)] flex flex-col p-4 space-y-4 z-40 pointer-events-auto select-none overflow-y-auto">
      
      {/* SECTION 1: Geopolitical Risk Intelligence Agent */}
      <div>
        <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2.5">
          <div className="flex items-center space-x-2">
            <BrainCircuit className="w-4 h-4 text-[#00F0FF]" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white">Geopolitical Risk Agent</span>
          </div>
          <span className="text-[8px] font-mono text-[#8899A6]">
            CONFIDENCE: {geopoliticalRiskAgent ? `${(geopoliticalRiskAgent.confidence * 100).toFixed(0)}%` : "94%"}
          </span>
        </div>

        <div className={`border rounded-lg p-3 ${riskColor} space-y-2`}>
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold">CORRIDOR RISK INDEX</span>
            <span className="text-base font-mono font-bold">{riskScore}%</span>
          </div>

          {/* Bar Graph Visualizer */}
          <div className="w-full h-2 bg-space-black/85 rounded overflow-hidden flex border border-white/5">
            <div className="bg-[#FF3B30]" style={{ width: `${riskBreakdown.kinetic}%` }} />
            <div className="bg-[#FFB800]" style={{ width: `${riskBreakdown.density}%` }} />
            <div className="bg-[#00F0FF]" style={{ width: `${riskBreakdown.sanctions}%` }} />
            <div className="bg-blue-500" style={{ width: `${riskBreakdown.weather}%` }} />
          </div>

          <div className="grid grid-cols-2 gap-1 text-[8px] font-mono text-white/90">
            <span className="flex items-center"><span className="w-1.5 h-1.5 rounded bg-[#FF3B30] mr-1" />Kinetic: {riskBreakdown.kinetic}%</span>
            <span className="flex items-center"><span className="w-1.5 h-1.5 rounded bg-[#FFB800] mr-1" />Density: {riskBreakdown.density}%</span>
            <span className="flex items-center"><span className="w-1.5 h-1.5 rounded bg-[#00F0FF] mr-1" />Sanctions: {riskBreakdown.sanctions}%</span>
            <span className="flex items-center"><span className="w-1.5 h-1.5 rounded bg-blue-500 mr-1" />Weather: {riskBreakdown.weather}%</span>
          </div>

          {/* Agent Narrative Analysis */}
          <div className="text-[9px] leading-relaxed text-[#8899A6] border-t border-white/10 pt-2 font-mono">
            <span className="text-white font-bold block mb-0.5 text-[8px]">EXPLAINABLE BRIEFING:</span>
            {geopoliticalRiskAgent ? geopoliticalRiskAgent.explanation : "Ingesting regional alerts and security coordinates to determine kinetic escalation signals..."}
          </div>
        </div>
      </div>

      {/* SECTION 2: Supply Chain Digital Twin Agent */}
      <div>
        <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2.5">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-[#00F0FF]" />
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white">Digital Twin Monitor</span>
          </div>
          <span className="text-[8px] font-mono text-[#00F0FF]">LIVE ASSETS</span>
        </div>

        {selectedVessel ? (
          <div className="bg-[#0C1622]/40 border border-white/10 rounded-lg p-3 space-y-2.5 font-mono text-[9px] text-white">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#FFB800] uppercase text-[10px]">{selectedVessel.name}</span>
              <span className="text-[8px] text-[#8899A6]">MMSI: {selectedVessel.mmsi}</span>
            </div>

            {/* Anomaly Check */}
            <div className={`p-2 rounded border flex items-center justify-between ${
              digitalTwinAgent?.anomalyDetected
                ? "bg-[#FF3B30]/10 border-[#FF3B30]/30 text-[#FF3B30]"
                : "bg-emerald-500/5 border-emerald-500/20 text-emerald-400"
            }`}>
              <div className="flex items-center space-x-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span className="font-bold uppercase">
                  {digitalTwinAgent?.anomalyDetected ? "ANOMALY DETECTED" : "NOMINAL TELEMETRY"}
                </span>
              </div>
              <span className="font-bold text-[8px]">SCORE: {digitalTwinAgent?.anomalyScore || "-0.01"}</span>
            </div>

            {/* Vessel Coordinates details */}
            <div className="grid grid-cols-3 gap-1 bg-space-black/50 p-1.5 rounded border border-white/5 text-center text-[8px]">
              <div>
                <span className="text-[#8899A6] block">SPEED</span>
                <span className="font-bold">{selectedVessel.speed} kts</span>
              </div>
              <div>
                <span className="text-[#8899A6] block">HEADING</span>
                <span className="font-bold">{selectedVessel.heading}°</span>
              </div>
              <div>
                <span className="text-[#8899A6] block">CARGO</span>
                <span className="font-bold text-[#00F0FF]">{selectedVessel.cargoVolume / 1000}k bbls</span>
              </div>
            </div>

            {/* Twin explainable route deviation */}
            <div className="text-[8px] leading-relaxed text-[#8899A6] bg-space-black/20 p-2 rounded border border-white/5">
              <span className="text-white font-bold block mb-0.5">ISOLATION FOREST REASONING:</span>
              {digitalTwinAgent ? digitalTwinAgent.explanation : "Evaluating heading alignment and lane limits to assess course deviations..."}
            </div>
          </div>
        ) : (
          <div className="bg-[#0C1622]/20 border border-white/10 rounded-lg p-4 text-center font-mono text-[9px] text-[#8899A6] flex flex-col items-center space-y-1">
            <HelpCircle className="w-5 h-5 text-[#8899A6]" />
            <span>Select a vessel on the 3D globe to check its Digital Twin status and course deviation anomalies.</span>
          </div>
        )}
      </div>

      {/* SECTION 3: Prescriptive Reroutes */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex items-center space-x-2 border-b border-white/10 pb-2 mb-2">
          <ShieldAlert className="w-4 h-4 text-[#00F0FF]" />
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white">Prescriptive Sourcing Reroutes</span>
        </div>

        <div className="space-y-2 overflow-y-auto pr-1 flex-1">
          {rerouteOptions.map((opt) => {
            let gradeColor = "text-emerald-400";
            let gradeProgressColor = "bg-emerald-500";
            if (opt.gradeMatch < 50) {
              gradeColor = "text-[#FF3B30] font-bold animate-pulse";
              gradeProgressColor = "bg-[#FF3B30]";
            } else if (opt.gradeMatch < 85) {
              gradeColor = "text-[#FFB800]";
              gradeProgressColor = "bg-[#FFB800]";
            }

            return (
              <div key={opt.id} className="bg-[#0C1622]/40 border border-white/10 rounded-lg p-2.5 space-y-2 font-mono text-[9px] text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <span className="w-3.5 h-3.5 rounded bg-[#00F0FF]/25 border border-[#00F0FF] text-[#00F0FF] flex items-center justify-center font-bold text-[8px]">{opt.rank}</span>
                    <span className="font-bold truncate max-w-[170px]">{opt.route}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[7px] text-[#8899A6] block">GRADE MATCH</span>
                    <span className={gradeColor}>{opt.gradeMatch}%</span>
                  </div>
                </div>

                <div className="w-full h-1 bg-space-black rounded-full overflow-hidden">
                  <div className={`h-full ${gradeProgressColor}`} style={{ width: `${opt.gradeMatch}%` }} />
                </div>

                <div className="grid grid-cols-3 gap-1 text-[8px] bg-space-black/50 p-1 rounded border border-white/5 text-center">
                  <div>
                    <span className="text-[#8899A6] block">LANDED COST</span>
                    <span className="font-bold flex items-center justify-center"><DollarSign className="w-2.5 h-2.5 text-emerald-400" />{opt.landedCost}/bbl</span>
                  </div>
                  <div>
                    <span className="text-[#8899A6] block">TRANSIT</span>
                    <span className="font-bold flex items-center justify-center"><Clock className="w-2.5 h-2.5 text-sky-400 mr-0.5" />{opt.transitTime}d</span>
                  </div>
                  <div>
                    <span className="text-[#8899A6] block">DEST PORT</span>
                    <span className="font-bold truncate">{opt.destinationPort.split(" ")[0]}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
