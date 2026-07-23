"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useLodestarStore } from "../store/useLodestarStore";
import { cesiumService } from "../services/cesium/cesiumService";
import { 
  Cartesian3, Color, IonResource, NearFarScalar, VerticalOrigin, 
  Viewer as CesiumViewer, JulianDate, ClockRange, ClockStep,
  PolylineDashMaterialProperty, PolylineGlowMaterialProperty, 
  ClassificationType, WebMapTileServiceImageryProvider, UrlTemplateImageryProvider
} from "cesium";
import { Viewer, Cesium3DTileset, Entity, PointGraphics, PolylineGraphics, LabelGraphics, EllipseGraphics, CylinderGraphics, ImageryLayer, CesiumComponentRef } from "resium";
import { useShips } from "../hooks/useShips";
import { Play, RotateCcw, Camera, Moon, Sun, Wind } from "lucide-react";

// World Port Index Coordinates for markers
const PORT_COORDS = [
  { name: "Port of Bandar Abbas", lat: 27.14, lng: 56.20, risk: "High Density" },
  { name: "Port of Fujairah", lat: 25.17, lng: 56.36, risk: "Bunkering Center" },
  { name: "Port of Jebel Ali", lat: 24.99, lng: 55.07, risk: "Commercial Hub" },
  { name: "Port of Sohar", lat: 24.41, lng: 56.63, risk: "Industrial Terminal" }
];

export default function MapDeck() {
  useShips(); // WebSocket stream proxy
  const vesselsMap = useLodestarStore((state) => state.vessels);
  const selectedVesselMmsi = useLodestarStore((state) => state.selectedVesselMmsi);
  const setSelectedVesselMmsi = useLodestarStore((state) => state.setSelectedVesselMmsi);
  const activeLayers = useLodestarStore((state) => state.activeLayers);
  const riskScore = useLodestarStore((state) => state.riskScore);
  const dayNightTime = useLodestarStore((state) => state.dayNightTime);
  const setDayNightTime = useLodestarStore((state) => state.setDayNightTime);
  const historicalPlaybackActive = useLodestarStore((state) => state.historicalPlaybackActive);
  const setHistoricalPlaybackActive = useLodestarStore((state) => state.setHistoricalPlaybackActive);
  const trafficSimulationActive = useLodestarStore((state) => state.trafficSimulationActive);
  const setTrafficSimulationActive = useLodestarStore((state) => state.setTrafficSimulationActive);
  const routeOptimizationActive = useLodestarStore((state) => state.routeOptimizationActive);
  const optimizedRouteCoords = useLodestarStore((state) => state.optimizedRouteCoords);
  const optimizedRouteMetrics = useLodestarStore((state) => state.optimizedRouteMetrics);

  const viewerRef = useRef<CesiumComponentRef<CesiumViewer>>(null);
  const [tokenReady, setTokenReady] = useState(false);
  const [dashOffset, setDashOffset] = useState(0);
  const [currentFlowOffset, setCurrentFlowOffset] = useState(0);
  const [tourIndex, setTourIndex] = useState(-1);
  const [fireHotspots, setFireHotspots] = useState<Array<{lat:number;lng:number;brightness:number;frp:number}>>([]);
  const weatherTileKey = process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY || "8d67dd0dbd38a9d68c773997634b5bcc";

  // Initialize Cesium Ion token + fetch NASA FIRMS fire data on mount
  useEffect(() => {
    (window as any).CESIUM_BASE_URL = "/cesium";
    const token = cesiumService.initializeToken();
    if (token) setTokenReady(true);

    // Fetch NASA FIRMS fire hotspots for the Hormuz region
    fetch("/api/firms?lat=26.56&lng=56.25&radius=500")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d?.events?.length) setFireHotspots(d.events); })
      .catch(() => {});
  }, []);

  // Animate flow dashes & ocean currents
  useEffect(() => {
    let animId: number;
    const animate = () => {
      setDashOffset((prev) => (prev + 0.008) % 1.0);
      setCurrentFlowOffset((prev) => (prev + 0.005) % 1.0);
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Sync lighting with dayNightTime slider
  useEffect(() => {
    if (viewerRef.current?.cesiumElement) {
      const viewer = viewerRef.current.cesiumElement;
      viewer.scene.globe.enableLighting = true;
      viewer.scene.globe.showWaterEffect = true;
      viewer.scene.fog.enabled = true;
      viewer.scene.postProcessStages.bloom.enabled = true;
      
      // Update Cesium Julian Date to represent day/night hours
      const date = new Date("2026-07-16T12:00:00Z");
      // Calculate float hours from dayNightTime
      const hours = Math.floor(dayNightTime);
      const minutes = Math.floor((dayNightTime - hours) * 60);
      date.setUTCHours(hours, minutes, 0, 0);
      viewer.clock.currentTime = JulianDate.fromDate(date);
    }
  }, [dayNightTime, tokenReady]);

  // Sync camera position
  useEffect(() => {
    if (viewerRef.current?.cesiumElement) {
      const viewer = viewerRef.current.cesiumElement;
      if (selectedVesselMmsi) {
        const ship = vesselsMap[selectedVesselMmsi];
        if (ship) {
          viewer.camera.flyTo({
            destination: Cartesian3.fromDegrees(ship.lng, ship.lat - 0.04, 3800),
            orientation: {
              heading: 0,
              pitch: -0.6,
              roll: 0,
            },
            duration: 2.0,
          });
        }
      } else if (tourIndex === -1) {
        // Normal View
        viewer.camera.flyTo({
          destination: Cartesian3.fromDegrees(56.3, 26.5 - 0.6, 260000),
          orientation: {
            heading: 0,
            pitch: -0.75,
            roll: 0,
          },
          duration: 3.0,
        });
      }
    }
  }, [selectedVesselMmsi, vesselsMap, tourIndex]);

  // Cinematic tour coordinator
  const runCinematicTour = () => {
    if (!viewerRef.current?.cesiumElement) return;
    const viewer = viewerRef.current.cesiumElement;
    setTourIndex(0);
    
    const tourWaypoints = [
      { coords: [56.36, 25.17, 8000], heading: 0.0, pitch: -0.5, desc: "Fujairah Sourcing anchorage" },
      { coords: [56.32, 26.41, 15000], heading: 320, pitch: -0.4, desc: "Strait of Hormuz Kinetic Risk Zone" },
      { coords: [55.07, 24.99, 12000], heading: 240, pitch: -0.6, desc: "Port of Jebel Ali congestion queue" },
      { coords: [56.3, 26.5 - 0.6, 260000], heading: 0, pitch: -0.75, desc: "Hormuz Chokepoint Overview" }
    ];

    let currentStep = 0;
    const executeStep = () => {
      if (currentStep >= tourWaypoints.length) {
        setTourIndex(-1);
        return;
      }
      const wp = tourWaypoints[currentStep];
      setTourIndex(currentStep);
      
      viewer.camera.flyTo({
        destination: Cartesian3.fromDegrees(wp.coords[0], wp.coords[1], wp.coords[2]),
        orientation: {
          heading: (wp.heading * Math.PI) / 180,
          pitch: wp.pitch,
          roll: 0,
        },
        duration: 4.0,
        complete: () => {
          currentStep++;
          setTimeout(executeStep, 2500); // Wait 2.5s at each location
        }
      });
    };
    executeStep();
  };

  if (!tokenReady) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#060B11] font-mono text-xs text-[#6F7E8C]">
        <div className="w-8 h-8 border-2 border-t-[#00F0FF] border-white/10 rounded-full animate-spin mb-4" />
        <span>INITIALIZING WebGL 3D GLOBE ENGINE...</span>
      </div>
    );
  }

  // Shipping corridors path
  const inboundPath = [
    Cartesian3.fromDegrees(57.3, 25.8),
    Cartesian3.fromDegrees(56.7, 26.3),
    Cartesian3.fromDegrees(56.45, 26.54),
    Cartesian3.fromDegrees(55.8, 26.7),
    Cartesian3.fromDegrees(55.1, 26.8),
  ];

  const outboundPath = [
    Cartesian3.fromDegrees(55.1, 26.6),
    Cartesian3.fromDegrees(55.7, 26.5),
    Cartesian3.fromDegrees(56.4, 26.3),
    Cartesian3.fromDegrees(57.2, 25.6),
  ];

  // Dynamic corridor colors
  const corridorColor = riskScore > 65 
    ? Color.fromCssColorString("#FF3B30") 
    : (riskScore > 40 ? Color.fromCssColorString("#FFB800") : Color.fromCssColorString("#00F0FF"));

  // Ocean current paths
  const oceanCurrents = [
    [Cartesian3.fromDegrees(57.5, 25.5), Cartesian3.fromDegrees(56.8, 26.1), Cartesian3.fromDegrees(56.3, 26.5)],
    [Cartesian3.fromDegrees(56.3, 26.5), Cartesian3.fromDegrees(55.6, 26.6), Cartesian3.fromDegrees(55.0, 26.5)]
  ];

  return (
    <div className="w-full h-full relative">
      <Viewer
        ref={viewerRef}
        full
        timeline={false}
        animation={false}
        homeButton={false}
        navigationHelpButton={false}
        sceneModePicker={false}
        baseLayerPicker={false}
        geocoder={false}
        infoBox={false}
        selectionIndicator={false}
        shadows={true}
        terrainProvider={undefined}
      >
        {/* OpenWeather precipitation overlay layer */}
        {activeLayers.weather && (
          <ImageryLayer
            imageryProvider={
              new UrlTemplateImageryProvider({
                url: `https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${weatherTileKey}`,
                minimumLevel: 0,
                maximumLevel: 18,
              })
            }
            alpha={0.6}
          />
        )}

        {/* Cesium OSM Buildings */}
        {activeLayers.military && (
          <Cesium3DTileset url={IonResource.fromAssetId(96188)} />
        )}

        {/* Shipping corridors glow */}
        {activeLayers.corridors && (
          <>
            <Entity name="Inbound Shipping Flow">
              <PolylineGraphics
                positions={inboundPath}
                width={5}
                material={
                  new PolylineDashMaterialProperty({
                    color: corridorColor,
                    dashLength: 20.0,
                    dashPattern: 3840, // creates animated spacing
                  })
                }
              />
            </Entity>
            <Entity name="Outbound Shipping Flow">
              <PolylineGraphics
                positions={outboundPath}
                width={5}
                material={
                  new PolylineDashMaterialProperty({
                    color: corridorColor,
                    dashLength: 20.0,
                    dashPattern: 3840,
                  })
                }
              />
            </Entity>
          </>
        )}

        {/* Ocean current flows */}
        {activeLayers.oceanCurrents && oceanCurrents.map((flow, idx) => (
          <Entity key={`flow-${idx}`} name="Tidal Ocean Current">
            <PolylineGraphics
              positions={flow}
              width={2}
              material={
                new PolylineDashMaterialProperty({
                  color: Color.fromCssColorString("#0077FF").withAlpha(0.5),
                  dashLength: 12.0,
                  dashPattern: 240,
                })
              }
            />
          </Entity>
        ))}

        {/* Glowing Translucent 3D Risk Hotspots */}
        {activeLayers.riskZones && (
          <>
            {/* Strait of Hormuz core cylinder */}
            <Entity
              id="risk-hormuz-core"
              name="Strait of Hormuz Choke Point Risk Zone"
              position={Cartesian3.fromDegrees(56.35, 26.42, 0)}
            >
              <CylinderGraphics
                length={6000} // 6km height
                topRadius={18000} // 18km radius
                bottomRadius={18000}
                material={Color.fromCssColorString("#FF3B30").withAlpha(0.22)}
                outline={true}
                outlineColor={Color.fromCssColorString("#FF3B30").withAlpha(0.6)}
                outlineWidth={1}
              />
            </Entity>

            {/* Qeshm military zone */}
            <Entity
              id="risk-qeshm-channel"
              name="Qeshm Military Zone"
              position={Cartesian3.fromDegrees(55.75, 26.75, 0)}
            >
              <CylinderGraphics
                length={4000}
                topRadius={12000}
                bottomRadius={12000}
                material={Color.fromCssColorString("#FFB800").withAlpha(0.18)}
                outline={true}
                outlineColor={Color.fromCssColorString("#FFB800").withAlpha(0.4)}
                outlineWidth={1}
              />
            </Entity>
          </>
        )}

        {/* Congestion density heatmap blocks */}
        {activeLayers.heatmaps && (
          <>
            <Entity position={Cartesian3.fromDegrees(56.20, 27.14, 0)}>
              <EllipseGraphics
                semiMajorAxis={25000}
                semiMinorAxis={25000}
                material={Color.fromCssColorString("#FF3B30").withAlpha(0.3)}
              />
            </Entity>
            <Entity position={Cartesian3.fromDegrees(56.36, 25.17, 0)}>
              <EllipseGraphics
                semiMajorAxis={30000}
                semiMinorAxis={30000}
                material={Color.fromCssColorString("#FFB800").withAlpha(0.25)}
              />
            </Entity>
          </>
        )}

        {/* Optimized avoidance route path */}
        {routeOptimizationActive && optimizedRouteCoords.length > 0 && (
          <Entity name="AI Safety Avoidance Path">
            <PolylineGraphics
              positions={optimizedRouteCoords.map(pt => Cartesian3.fromDegrees(pt[0], pt[1], 150))}
              width={6}
              material={
                new PolylineGlowMaterialProperty({
                  color: Color.fromCssColorString("#00FF66"),
                  glowPower: 0.35,
                  taperPower: 0.9,
                })
              }
            />
          </Entity>
        )}

        {/* Live Vessels rendering */}
        {activeLayers.ais &&
          Object.values(vesselsMap).map((ship) => {
            const isSelected = selectedVesselMmsi === ship.mmsi;
            
            // Adjust latitude/longitude coordinates smoothly under traffic simulation mode
            let renderLat = ship.lat;
            let renderLng = ship.lng;
            if (trafficSimulationActive) {
              const headingRad = (ship.heading * Math.PI) / 180;
              // Project vessel forward in time (approx 15 minutes displacement)
              renderLat += Math.sin(headingRad) * 0.05;
              renderLng += Math.cos(headingRad) * 0.05;
            }

            let pointColor = Color.fromCssColorString("#00F0FF");
            if (ship.sanctioned) {
              pointColor = Color.fromCssColorString("#FF3B30");
            } else if (isSelected) {
              pointColor = Color.fromCssColorString("#FFB800");
            }

            return (
              <React.Fragment key={ship.mmsi}>
                <Entity
                  id={`ship-${ship.mmsi}`}
                  position={Cartesian3.fromDegrees(renderLng, renderLat, 0)}
                  onClick={() => setSelectedVesselMmsi(ship.mmsi)}
                >
                  <PointGraphics
                    pixelSize={isSelected ? 16 : 10}
                    color={pointColor}
                    outlineColor={Color.fromCssColorString("#060B11")}
                    outlineWidth={2}
                  />
                  <LabelGraphics
                    text={ship.name}
                    font="10px JetBrains Mono"
                    fillColor={Color.WHITE}
                    outlineColor={Color.BLACK}
                    outlineWidth={2}
                    showBackground={true}
                    backgroundColor={Color.fromCssColorString("#0C1622").withAlpha(0.85)}
                    backgroundPadding={new Cartesian3(6, 4, 0)}
                    verticalOrigin={VerticalOrigin.BOTTOM}
                    pixelOffset={new Cartesian3(0, -14, 0)}
                    scaleByDistance={new NearFarScalar(1000, 1.0, 50000, 0.4)}
                  />
                </Entity>
              </React.Fragment>
            );
          })}

        {/* NASA FIRMS Active Fire / Thermal Anomaly Hotspots */}
        {fireHotspots.map((hotspot, idx) => (
          <Entity
            key={`firms-${idx}`}
            name={`Thermal Anomaly — FRP ${hotspot.frp?.toFixed(1)} MW`}
            position={Cartesian3.fromDegrees(hotspot.lng, hotspot.lat, 0)}
          >
            <CylinderGraphics
              length={3000}
              topRadius={6000}
              bottomRadius={6000}
              material={Color.fromCssColorString(hotspot.frp > 50 ? "#FF3B30" : "#FF8C00").withAlpha(0.45)}
              outline={true}
              outlineColor={Color.fromCssColorString("#FF5500").withAlpha(0.8)}
              outlineWidth={1}
            />
          </Entity>
        ))}

        {/* Major regional Ports directory */}
        {PORT_COORDS.map((port, idx) => (
          <Entity
            key={`port-${idx}`}
            position={Cartesian3.fromDegrees(port.lng, port.lat, 0)}
          >
            <PointGraphics
              pixelSize={6}
              color={Color.fromCssColorString("#00FFAA")}
              outlineColor={Color.BLACK}
              outlineWidth={1}
            />
            <LabelGraphics
              text={`⚓ ${port.name.replace("Port of ", "")}`}
              font="8px Inter"
              fillColor={Color.fromCssColorString("#8FFFD4")}
              outlineColor={Color.BLACK}
              outlineWidth={1}
              verticalOrigin={VerticalOrigin.TOP}
              pixelOffset={new Cartesian3(0, 8, 0)}
              scaleByDistance={new NearFarScalar(1000, 1.0, 45000, 0.3)}
            />
          </Entity>
        ))}
      </Viewer>

      {/* Floating HUD controls for Cinematic view */}
      <div className="absolute top-18 left-4 z-40 flex flex-col space-y-2 pointer-events-auto">
        <button
          onClick={runCinematicTour}
          className="flex items-center space-x-2 px-3 py-2 text-xs font-mono tracking-wider text-white bg-space-black/60 backdrop-blur-md border border-white/10 hover:border-[#00F0FF]/40 rounded shadow-lg transition-all"
        >
          <Camera className={`w-4 h-4 text-[#00F0FF] ${tourIndex !== -1 ? "animate-pulse" : ""}`} />
          <span>{tourIndex !== -1 ? `TOUR ACTIVE (WP: ${tourIndex + 1})` : "EXECUTE CINEMATIC TOUR"}</span>
        </button>

        {/* Day/Night quick adjust HUD */}
        <div className="flex items-center space-x-3 px-3.5 py-2.5 bg-space-black/60 backdrop-blur-md border border-white/10 rounded shadow-lg">
          {dayNightTime < 6 || dayNightTime > 18 ? (
            <Moon className="w-4 h-4 text-sky-400" />
          ) : (
            <Sun className="w-4 h-4 text-[#FFB800]" />
          )}
          <input
            type="range"
            min="0"
            max="23.9"
            step="0.1"
            value={dayNightTime}
            onChange={(e) => setDayNightTime(parseFloat(e.target.value))}
            className="w-24 accent-[#00F0FF] cursor-pointer h-1 rounded"
          />
          <span className="text-[10px] font-mono text-cool-slate w-10 text-right">
            {Math.floor(dayNightTime).toString().padStart(2, "0")}:
            {Math.floor((dayNightTime % 1) * 60).toString().padStart(2, "0")}
          </span>
        </div>
      </div>

      {/* Optimized Route HUD statistics */}
      {routeOptimizationActive && optimizedRouteMetrics && (
        <div className="absolute bottom-4 right-4 z-40 glass-panel-success p-3 rounded-lg border border-[#00FF66]/20 font-mono text-[9px] w-64 text-white space-y-1.5">
          <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-1.5">
            <span className="font-bold text-[#00FF66] uppercase text-[10px]">AI Optimized Route Active</span>
            <Wind className="w-3.5 h-3.5 text-[#00FF66]" />
          </div>
          <div className="flex justify-between">
            <span className="text-[#8899A6]">DISTANCE:</span>
            <span className="font-bold">{optimizedRouteMetrics.distance_km} KM</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#8899A6]">EST. TRANSIT:</span>
            <span className="font-bold">{optimizedRouteMetrics.estimated_transit_hours} HOURS</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#8899A6]">THREAT RATING:</span>
            <span className="font-bold text-[#00FF66]">{optimizedRouteMetrics.geopolitical_threat_rating}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#8899A6]">SAFETY SCORE:</span>
            <span className="font-bold text-[#00FF66]">{optimizedRouteMetrics.overall_safety_score} / 100</span>
          </div>
        </div>
      )}
    </div>
  );
}
