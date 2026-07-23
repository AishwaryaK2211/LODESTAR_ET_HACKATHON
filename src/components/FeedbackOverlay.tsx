"use client";

import React from "react";
import { useLodestarStore } from "../store/useLodestarStore";
import { useQueryClient } from "@tanstack/react-query";
import { WifiOff, AlertTriangle, RefreshCw, Loader } from "lucide-react";

interface FeedbackOverlayProps {
  isLoading: boolean;
  hasErrors: boolean;
}

export default function FeedbackOverlay({ isLoading, hasErrors }: FeedbackOverlayProps) {
  const isOnline = useLodestarStore((state) => state.isOnline);
  const queryClient = useQueryClient();

  const handleRetryAll = () => {
    console.log("[FeedbackOverlay] Refetching all stale queries...");
    queryClient.invalidateQueries();
  };

  // Fullscreen Loading Skeleton
  if (isLoading) {
    return (
      <div className="absolute inset-0 bg-space-black/90 z-[99] flex flex-col items-center justify-center font-mono text-xs select-none">
        <Loader className="w-8 h-8 text-electric-cyan animate-spin mb-4" />
        <span className="tracking-[0.2em] text-white">LODESTAR COMMAND DECK INITIALIZING...</span>
        <span className="text-[10px] text-cool-slate mt-2">STREAMING LIVE AIS CORRIDOR METRICS</span>
      </div>
    );
  }

  return (
    <>
      {/* Offline Alert Banner */}
      {!isOnline && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-[60] flex items-center space-x-2 bg-alert-red/90 border border-alert-red text-white text-xs font-mono px-4 py-2 rounded-lg shadow-lg pointer-events-auto">
          <WifiOff className="w-4 h-4 animate-bounce" />
          <span>NETWORK OFFLINE: RE-ESTABLISHING PLATFORM GATEWAY...</span>
        </div>
      )}

      {/* Query Fetch Error Banner */}
      {hasErrors && (
        <div className="absolute bottom-36 left-4 z-[60] flex items-center space-x-3 bg-warning-amber/95 border border-warning-amber text-space-black text-xs font-mono px-4 py-2.5 rounded-lg shadow-lg pointer-events-auto">
          <AlertTriangle className="w-4 h-4" />
          <div className="flex flex-col">
            <span className="font-bold">TELEMETRY DEGRADATION DETECTED</span>
            <span className="text-[9px] opacity-80">One or more external API streams rate-limited (429).</span>
          </div>
          <button
            onClick={handleRetryAll}
            className="ml-2 bg-space-black text-white hover:bg-muted-steel px-2 py-1 rounded text-[10px] font-bold flex items-center transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1" /> RETRY
          </button>
        </div>
      )}
    </>
  );
}
