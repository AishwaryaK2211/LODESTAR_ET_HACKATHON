"use client";

import dynamic from "next/dynamic";
import { Loader } from "lucide-react";

// Dynamically import CommandCenter with SSR disabled to prevent CesiumJS window references from failing on server
const CommandCenter = dynamic(() => import("../components/CommandCenter"), {
  ssr: false,
  loading: () => (
    <div className="w-screen h-screen flex flex-col items-center justify-center bg-[#060B11] font-mono text-xs text-cool-slate">
      <Loader className="w-8 h-8 text-electric-cyan animate-spin mb-4" />
      <span className="tracking-[0.2em] text-white">LOADING LODESTAR OPERATIONS CENTER...</span>
    </div>
  ),
});

export default function Home() {
  return <CommandCenter />;
}
