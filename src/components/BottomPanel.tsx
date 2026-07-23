"use client";

import React, { useState, useEffect } from "react";
import { useLodestarStore } from "../store/useLodestarStore";
import { Sliders, Play, Pause, AlertTriangle, ShieldCheck, TrendingUp, TrendingDown, RefreshCcw } from "lucide-react";

export default function BottomPanel() {
  const scenario = useLodestarStore((state) => state.scenario);
  const setScenario = useLodestarStore((state) => state.setScenario);
  
  const remainingSprDays = useLodestarStore((state) => state.remainingSprDays);
  const macroImpacts = useLodestarStore((state) => state.macroImpacts);

  // Agent State Objects
  const scenarioModellerAgent = useLodestarStore((state) => state.scenarioModellerAgent);
  const strategicReserveAgent = useLodestarStore((state) => state.strategicReserveAgent);
  const procurementOrchestratorAgent = useLodestarStore((state) => state.procurementOrchestratorAgent);

  // Play/Pause / Simulation speed states
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [timelineVal, setTimelineVal] = useState(45);

  // Auto-scrub timeline
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      interval = setInterval(() => {
        setTimelineVal((prev) => (prev >= 100 ? 0 : prev + 0.15 * speed));
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying, speed]);

  // Determine color for cover days warning
  let coverDaysColor = "text-emerald-400";
  let showWarningIcon = false;
  if (remainingSprDays < 4.0) {
    coverDaysColor = "text-[#FF3B30] font-bold animate-pulse";
    showWarningIcon = true;
  } else if (remainingSprDays < 7.0) {
    coverDaysColor = "text-[#FFB800]";
    showWarningIcon = true;
  }

  return (
    <footer className="glass-panel w-full h-36 flex items-center justify-between p-3.5 z-40 pointer-events-auto select-none font-mono">
      {/* SECTION 1: Scenario Modeller Sliders & SPR (Left) */}
      <div className="flex-1 max-w-lg pr-4 border-r border-white/10 flex flex-col justify-center space-y-2">
        <div className="flex items-center space-x-2 text-[10px] font-bold text-white uppercase">
          <Sliders className="w-3.5 h-3.5 text-[#00F0FF]" />
          <span>Disruption Modeller & SPR Inputs</span>
        </div>

        <div className="grid grid-cols-3 gap-3 text-[9px]">
          {/* Slider 1: Hormuz Disruption */}
          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-[#8899A6]">DISRUPTION %</span>
              <span className="text-[#FFB800] font-bold">{scenario.disruptionPercentage}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={scenario.disruptionPercentage}
              onChange={(e) => setScenario({ disruptionPercentage: parseInt(e.target.value, 10) })}
              className="w-full accent-[#FFB800] bg-space-black/50 h-1 rounded cursor-pointer"
            />
          </div>

          {/* Slider 2: Substitution Rate */}
          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-[#8899A6]">SUBSTITUTION %</span>
              <span className="text-[#00F0FF] font-bold">{scenario.substitutionRate}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={scenario.substitutionRate}
              onChange={(e) => setScenario({ substitutionRate: parseInt(e.target.value, 10) })}
              className="w-full accent-[#00F0FF] bg-space-black/50 h-1 rounded cursor-pointer"
            />
          </div>

          {/* Slider 3: SPR Days cover */}
          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-[#8899A6]">SPR COVER BASE</span>
              <span className="text-white font-bold">{scenario.sprDrawdownDays}d</span>
            </div>
            <input
              type="range"
              min="3"
              max="45"
              step="0.5"
              value={scenario.sprDrawdownDays}
              onChange={(e) => setScenario({ sprDrawdownDays: parseFloat(e.target.value) })}
              className="w-full accent-white bg-space-black/50 h-1 rounded cursor-pointer"
            />
          </div>
        </div>

        {/* Narrative Scenario outputs */}
        <div className="text-[8px] leading-tight text-[#8899A6] max-h-12 overflow-y-auto bg-space-black/30 p-1.5 rounded border border-white/5">
          <span className="text-white font-bold block mb-0.5">SCENARIO MODELLER COMPARISON:</span>
          {scenarioModellerAgent ? scenarioModellerAgent.comparisonSummary : "Recalculating comparative scenario metrics..."}
        </div>
      </div>

      {/* SECTION 2: Procurement Sourcing Mix (Center) */}
      <div className="w-80 px-4 border-r border-white/10 flex flex-col justify-center space-y-1.5 h-full">
        <div className="flex items-center justify-between text-[10px] text-white">
          <span className="font-bold flex items-center"><ShieldCheck className="w-3.5 h-3.5 text-[#00FF66] mr-1" />Procurement Sourcing Mix</span>
          <span className="text-[#8899A6] text-[8px]">ACTIVE PROFILE</span>
        </div>

        <div className="bg-[#0C1622]/45 border border-white/10 rounded p-1.5 space-y-1">
          <div className="grid grid-cols-5 text-[7px] text-[#8899A6] border-b border-white/10 pb-0.5 text-center font-bold">
            <span>IRAQ</span>
            <span>SAUDI</span>
            <span>UAE</span>
            <span>W.AFR</span>
            <span>AMER</span>
          </div>
          <div className="grid grid-cols-5 text-[9px] text-[#00F0FF] text-center font-bold font-mono">
            <span>{procurementOrchestratorAgent?.optimizedMix?.["Basra Light (Iraq)"] || "35.2"}%</span>
            <span>{procurementOrchestratorAgent?.optimizedMix?.["Arab Light (Saudi Arabia)"] || "28.5"}%</span>
            <span>{procurementOrchestratorAgent?.optimizedMix?.["Murban (Abu Dhabi)"] || "18.1"}%</span>
            <span>{procurementOrchestratorAgent?.optimizedMix?.["Bonny Light (Nigeria)"] || "12.0"}%</span>
            <span>{procurementOrchestratorAgent?.optimizedMix?.["WTI Houston (US Gulf)"] || "6.2"}%</span>
          </div>
          <div className="grid grid-cols-5 text-[7px] text-[#8899A6] text-center font-mono">
            <span>Landed:</span>
            <span>Landed:</span>
            <span>Landed:</span>
            <span>Landed:</span>
            <span>Landed:</span>
          </div>
          <div className="grid grid-cols-5 text-[8px] text-white text-center font-mono font-bold">
            <span>${procurementOrchestratorAgent?.suppliers?.[0]?.landed_cost || "83.6"}</span>
            <span>${procurementOrchestratorAgent?.suppliers?.[1]?.landed_cost || "85.6"}</span>
            <span>${procurementOrchestratorAgent?.suppliers?.[2]?.landed_cost || "86.3"}</span>
            <span>${procurementOrchestratorAgent?.suppliers?.[3]?.landed_cost || "89.6"}</span>
            <span>${procurementOrchestratorAgent?.suppliers?.[4]?.landed_cost || "91.1"}</span>
          </div>
        </div>
      </div>

      {/* SECTION 3: Strategic Reserve (Right) */}
      <div className="flex-1 pl-4 flex items-center justify-around gap-2 h-full">
        {/* Coverage Countdown */}
        <div className="text-center font-mono space-y-0.5">
          <span className="text-[7px] block text-[#8899A6] tracking-wider uppercase">Cover Remaining</span>
          <span className={`text-base font-bold flex items-center justify-center ${coverDaysColor}`}>
            {showWarningIcon && <AlertTriangle className="w-3.5 h-3.5 mr-1 text-[#FFB800] animate-pulse" />}
            {remainingSprDays} DAYS
          </span>
          <span className="text-[7px] block text-[#8899A6] uppercase">SPR Drawdown:</span>
          <span className="text-[9px] text-[#00F0FF] font-bold block">
            {strategicReserveAgent ? `${strategicReserveAgent.drawdownRateMbd} Mbd` : "0.55 Mbd"}
          </span>
        </div>

        {/* CPI impact */}
        <div className="text-center space-y-0.5">
          <span className="text-[7px] block text-[#8899A6] tracking-wider uppercase">CPI Inflation</span>
          <span className="text-base font-bold text-[#FF3B30] flex items-center justify-center">
            <TrendingUp className="w-3 h-3 mr-1 text-[#FF3B30]" />
            +{macroImpacts.cpiDelta.toFixed(2)}pp
          </span>
          <span className="text-[7px] block text-[#8899A6]">Macro Margin drag</span>
        </div>

        {/* GDP Drag */}
        <div className="text-center space-y-0.5">
          <span className="text-[7px] block text-[#8899A6] tracking-wider uppercase">GDP Growth</span>
          <span className="text-base font-bold text-[#FFB800] flex items-center justify-center">
            <TrendingDown className="w-3 h-3 mr-1 text-[#FFB800]" />
            -{macroImpacts.gdpDrag.toFixed(2)}%
          </span>
          <span className="text-[7px] block text-[#8899A6]">National Growth</span>
        </div>

        {/* Capital CAD Widening */}
        <div className="text-center space-y-0.5">
          <span className="text-[7px] block text-[#8899A6] tracking-wider uppercase">CAD Widening</span>
          <span className="text-base font-bold text-white block">
            +${macroImpacts.cadIncrease.toFixed(1)}B
          </span>
          <span className="text-[7px] block text-[#8899A6]">Trade Deficit</span>
        </div>
      </div>
    </footer>
  );
}
