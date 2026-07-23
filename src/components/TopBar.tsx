"use client";

import React from "react";
import { useLodestarStore } from "../store/useLodestarStore";
import { Activity, Shield, TrendingUp, TrendingDown, Wifi, WifiOff } from "lucide-react";
import { useOilPrices } from "../hooks/useOilPrices";

import { FALLBACK_PRICES } from "../constants/index";

export default function TopBar() {
  const isOnline = useLodestarStore((state) => state.isOnline);
  const isWebSocketConnected = useLodestarStore((state) => state.isWebSocketConnected);
  const latencyMs = useLodestarStore((state) => state.latencyMs);
  const riskScore = useLodestarStore((state) => state.riskScore);
  const vesselsMap = useLodestarStore((state) => state.vessels);
  const activeShipsCount = Object.keys(vesselsMap).length;

  // Real data hooks
  const { data: oilData } = useOilPrices();
  const storePrices = useLodestarStore((state) => state.prices);
  // Merge: API data overrides store defaults, store overrides FALLBACK_PRICES
  // This ensures brentChange/wtiChange are never undefined even during loading
  const prices = { ...FALLBACK_PRICES, ...storePrices, ...(oilData ?? {}) };


  // Determine risk alert colors
  let riskColorClass = "text-electric-cyan glow-cyan border-electric-cyan/30";
  let riskLabel = "STABLE";
  if (riskScore > 60) {
    riskColorClass = "text-alert-red glow-red border-alert-red/30";
    riskLabel = "CRITICAL";
  } else if (riskScore > 40) {
    riskColorClass = "text-warning-amber glow-amber border-warning-amber/30";
    riskLabel = "WARNING";
  }

  return (
    <header className="glass-panel w-full h-16 flex items-center justify-between px-6 z-50 pointer-events-auto select-none">
      {/* Brand Logo */}
      <div className="flex items-center space-x-3">
        <div className="w-8 h-8 rounded-lg bg-electric-cyan/20 border border-electric-cyan flex items-center justify-center">
          <Activity className="w-5 h-5 text-electric-cyan animate-pulse" />
        </div>
        <div>
          <span className="font-bold text-lg tracking-[0.25em] text-white">LODESTAR</span>
          <span className="text-[9px] block text-cool-slate font-mono uppercase tracking-[0.1em] mt-[-3px]">Decision Intelligence</span>
        </div>
      </div>

      {/* Center Telemetry Widgets */}
      <div className="flex items-center space-x-8 font-mono text-xs">
        {/* Risk Score Indicator */}
        <div className={`flex items-center space-x-3 px-4 py-1.5 rounded border ${riskColorClass}`}>
          <Shield className="w-4 h-4" />
          <div>
            <span className="text-[10px] block text-cool-slate uppercase">Threat Level</span>
            <span className="font-bold text-sm tracking-wider">{riskLabel} : {riskScore}%</span>
          </div>
        </div>

        {/* Brent Price */}
        <div className="flex items-center space-x-2 border-r border-muted-steel/50 pr-6">
          <div>
            <span className="text-[9px] block text-cool-slate uppercase">Brent Crude</span>
            <span className="text-white font-bold">${prices.brent.toFixed(2)}</span>
          </div>
          {prices.brentChange >= 0 ? (
            <span className="text-emerald-500 flex items-center"><TrendingUp className="w-3.5 h-3.5 mr-0.5" />+{prices.brentChange.toFixed(2)}</span>
          ) : (
            <span className="text-alert-red flex items-center"><TrendingDown className="w-3.5 h-3.5 mr-0.5" />{prices.brentChange.toFixed(2)}</span>
          )}
        </div>

        {/* WTI Price */}
        <div className="flex items-center space-x-2 border-r border-muted-steel/50 pr-6">
          <div>
            <span className="text-[9px] block text-cool-slate uppercase">WTI Crude</span>
            <span className="text-white font-bold">${prices.wti.toFixed(2)}</span>
          </div>
          {prices.wtiChange >= 0 ? (
            <span className="text-emerald-500 flex items-center"><TrendingUp className="w-3.5 h-3.5 mr-0.5" />+{prices.wtiChange.toFixed(2)}</span>
          ) : (
            <span className="text-alert-red flex items-center"><TrendingDown className="w-3.5 h-3.5 mr-0.5" />{prices.wtiChange.toFixed(2)}</span>
          )}
        </div>

        {/* Active Tankers */}
        <div className="hidden md:block">
          <span className="text-[9px] block text-cool-slate uppercase">Active Tankers</span>
          <span className="text-white font-bold text-sm">{activeShipsCount} in box</span>
        </div>
      </div>

      {/* Right Connection Stats & Latency */}
      <div className="flex items-center space-x-4 font-mono text-[10px]">
        {/* Offline Alert */}
        {!isOnline ? (
          <span className="bg-alert-red/20 text-alert-red border border-alert-red/40 px-2 py-0.5 rounded flex items-center">
            <WifiOff className="w-3.5 h-3.5 mr-1" /> OFFLINE
          </span>
        ) : (
          <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded flex items-center">
            <Wifi className="w-3.5 h-3.5 mr-1" /> ONLINE
          </span>
        )}

        {/* Socket Status */}
        {isWebSocketConnected ? (
          <span className="bg-electric-cyan/10 text-electric-cyan border border-electric-cyan/30 px-2 py-0.5 rounded flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-electric-cyan mr-1.5 animate-ping" />
            STREAMING
          </span>
        ) : (
          <span className="bg-warning-amber/10 text-warning-amber border border-warning-amber/30 px-2 py-0.5 rounded flex items-center">
            <span className="w-1.5 h-1.5 rounded-full bg-warning-amber mr-1.5" />
            SIMULATED
          </span>
        )}

        {/* Latency Badge */}
        <div className="bg-muted-steel/50 border border-muted-steel px-2 py-0.5 rounded text-cool-slate">
          LATENCY: <span className="text-white font-bold">{latencyMs}ms</span>
        </div>
      </div>
    </header>
  );
}
