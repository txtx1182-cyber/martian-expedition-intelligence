import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import HeaderBar from './components/HeaderBar';
import TraversePlannerDrawer from './components/TraversePlannerDrawer';
import MarsTrekMap from './components/MarsTrekMap';
import TargetEvidenceCard from './components/TargetEvidenceCard';
import ElevationProfileDrawer from './components/ElevationProfileDrawer';
import SepAlertBanner from './components/SepAlertBanner';
import EnvHonestyModal from './components/EnvHonestyModal';
import { VERIFIED_TARGETS, PRESET_SORTIES } from './data/marsDossierData';

export default function App() {
  // Planetary Map Modes:
  // 'OPTICAL', 'MOLA_ELEVATION', 'MOLA_GRAY', 'CELESTIA', 'FREE_BLEND'
  const [activeMapMode, setActiveMapMode] = useState('FREE_BLEND');

  // Tile Layer Opacities (NASA Mars Trek WMTS)
  const [layerOpacities, setLayerOpacities] = useState({
    mars_optical: 1.0,
    mola_color: 0.0,
    mola_gray: 0.0,
    celestia_shaded: 1.0,
    themis_ir: 0.0,
    meda_atmos: 0.0
  });

  // Active Target ID (Default to T7 Bright Angel / Cheyava Falls)
  const [activeTargetId, setActiveTargetId] = useState('T7');

  // Route Planner Tabs: 'SORTIES' | 'BUILD_EVA' | 'LAYERS'
  const [routeTab, setRouteTab] = useState('SORTIES');

  // Active Sortie ID (Default to sortie-1: Neretva -> Bright Angel Micro-EVA)
  const [activeSortieId, setActiveSortieId] = useState('sortie-1');

  // Custom User Placed / Built Route Waypoints
  const [customRouteWaypoints, setCustomRouteWaypoints] = useState([]);

  // Map Click Waypoint Mode toggle
  const [isMapClickWaypointMode, setIsMapClickWaypointMode] = useState(false);

  // Astronaut walking speed in m/s (default 0.5 m/s)
  const [astronautSpeedMs, setAstronautSpeedMs] = useState(0.5);

  // Auto-fit "Fly to Route" trigger counter
  const [flyToRouteTrigger, setFlyToRouteTrigger] = useState(0);

  // Environmental Honesty Modal State
  const [isEnvHonestyOpen, setIsEnvHonestyOpen] = useState(false);

  // SEP Alert State
  const [sepAlertActive, setSepAlertActive] = useState(false);

  // Hovered Traverse Point along Elevation Profile
  const [hoveredTraversePoint, setHoveredTraversePoint] = useState(null);

  // Sliding Taskbar / Drawer States
  const [isLeftDrawerOpen, setIsLeftDrawerOpen] = useState(true);
  const [isRightDrawerOpen, setIsRightDrawerOpen] = useState(true);

  const handleSelectTarget = (targetId) => {
    setActiveTargetId(targetId);
    if (targetId) {
      setIsRightDrawerOpen(true);
    }
  };

  const handleToggleCleanMap = () => {
    const anyOpen = isLeftDrawerOpen || (Boolean(activeTargetId) && isRightDrawerOpen);
    if (anyOpen) {
      setIsLeftDrawerOpen(false);
      setIsRightDrawerOpen(false);
    } else {
      setIsLeftDrawerOpen(true);
      if (activeTargetId) {
        setIsRightDrawerOpen(true);
      }
    }
  };

  const handleOpacityChange = (layerId, newOpacity) => {
    setLayerOpacities(prev => {
      const updated = { ...prev, [layerId]: newOpacity };
      if (layerId === 'themis_ir') updated.thermal = newOpacity;
      if (layerId === 'thermal') updated.themis_ir = newOpacity;
      return updated;
    });
  };

  // Compute active route points based on active tab
  const activeRoutePoints = useMemo(() => {
    if (routeTab === 'BUILD_EVA') {
      return customRouteWaypoints;
    }
    // Default to active sortie
    const sortie = PRESET_SORTIES.find(s => s.id === activeSortieId) || PRESET_SORTIES[0];
    return sortie.targetIds.map(tid => {
      const t = VERIFIED_TARGETS.find(vt => vt.id === tid);
      if (!t) return null;
      return {
        id: t.id,
        name: t.name,
        targetId: t.id,
        lat: t.lat,
        lng: t.lng,
        elevation: t.elevation
      };
    }).filter(Boolean);
  }, [routeTab, activeSortieId, customRouteWaypoints]);

  const handleSelectSortie = (sortieId) => {
    setActiveSortieId(sortieId);
    setRouteTab('SORTIES');
    setIsMapClickWaypointMode(false);
    setFlyToRouteTrigger(prev => prev + 1);

    const sortie = PRESET_SORTIES.find(s => s.id === sortieId);
    if (sortie && sortie.targetIds && sortie.targetIds.length > 0) {
      setActiveTargetId(sortie.targetIds[0]);
    }
  };

  const handleAddTargetToRoute = (targetId) => {
    const target = VERIFIED_TARGETS.find(t => t.id === targetId);
    if (!target) return;
    const newPoint = {
      id: target.id,
      name: target.name,
      targetId: target.id,
      lat: target.lat,
      lng: target.lng,
      elevation: target.elevation
    };
    setCustomRouteWaypoints(prev => [...prev, newPoint]);
    setRouteTab('BUILD_EVA');
    setIsLeftDrawerOpen(true);
    setFlyToRouteTrigger(prev => prev + 1);
  };

  const handleRemoveWaypoint = (index) => {
    setCustomRouteWaypoints(prev => prev.filter((_, i) => i !== index));
  };

  const handleUndoLastWaypoint = () => {
    setCustomRouteWaypoints(prev => prev.slice(0, -1));
  };

  const handleClearCustomRoute = () => {
    setCustomRouteWaypoints([]);
    setIsMapClickWaypointMode(false);
  };

  const handleMapClickAddWaypoint = ({ lat, lng, elevation }) => {
    const wpNum = customRouteWaypoints.length + 1;
    const newWp = {
      id: `WP-${wpNum}`,
      name: `Waypoint ${wpNum}`,
      lat,
      lng,
      elevation
    };
    setCustomRouteWaypoints(prev => [...prev, newWp]);
    setRouteTab('BUILD_EVA');
  };

  const handleFlyToRoute = () => {
    setFlyToRouteTrigger(prev => prev + 1);
  };

  const activeTarget = VERIFIED_TARGETS.find(t => t.id === activeTargetId) || null;

  return (
    <div className="w-screen h-screen flex flex-col bg-[#F8F9FA] text-[#0F172A] font-sans overflow-hidden">
      {/* Top Editorial Command & Telemetry Bar */}
      <HeaderBar
        sepAlertActive={sepAlertActive}
        onTriggerSepAlert={() => setSepAlertActive(true)}
        onResetSepAlert={() => setSepAlertActive(false)}
        activeTargetId={activeTargetId}
        onSelectTarget={handleSelectTarget}
        onOpenEnvHonestyModal={() => setIsEnvHonestyOpen(true)}
        isLeftDrawerOpen={isLeftDrawerOpen}
        onToggleLeftDrawer={() => setIsLeftDrawerOpen(prev => !prev)}
        isRightDrawerOpen={isRightDrawerOpen}
        onToggleRightDrawer={() => setIsRightDrawerOpen(prev => !prev)}
        onToggleCleanMap={handleToggleCleanMap}
      />

      {/* Emergency SEP Proton Storm Alarm Dropdown */}
      <SepAlertBanner
        isActive={sepAlertActive}
        onDismiss={() => setSepAlertActive(false)}
        onNavigateToShelter={(shelterId) => handleSelectTarget(shelterId)}
      />

      {/* Main Full-Viewport Spatial Workspace */}
      <main className="flex-1 w-full h-[calc(100vh-56px)] relative flex overflow-hidden">
        {/* Left Floating Drawer: Traverse Planner & 4 Planetary Map Modes */}
        <TraversePlannerDrawer
          activeTab={routeTab}
          onSelectTab={setRouteTab}
          activeSortieId={activeSortieId}
          onSelectSortie={handleSelectSortie}
          customRouteWaypoints={customRouteWaypoints}
          onAddTargetToRoute={handleAddTargetToRoute}
          onRemoveWaypoint={handleRemoveWaypoint}
          onUndoLastWaypoint={handleUndoLastWaypoint}
          onClearCustomRoute={handleClearCustomRoute}
          isMapClickWaypointMode={isMapClickWaypointMode}
          onToggleMapClickMode={() => setIsMapClickWaypointMode(prev => !prev)}
          astronautSpeedMs={astronautSpeedMs}
          onChangeAstronautSpeed={setAstronautSpeedMs}
          onFlyToRoute={handleFlyToRoute}
          activeRoutePoints={activeRoutePoints}
          activeMapMode={activeMapMode}
          onSelectMapMode={setActiveMapMode}
          layerOpacities={layerOpacities}
          onOpacityChange={handleOpacityChange}
          activeTargetId={activeTargetId}
          onSelectTarget={handleSelectTarget}
          onOpenEnvHonestyModal={() => setIsEnvHonestyOpen(true)}
          isOpen={isLeftDrawerOpen}
          onToggleOpen={() => setIsLeftDrawerOpen(prev => !prev)}
        />

        {/* Center: Real Web Mercator Planetary Satellite Map (Leaflet) */}
        <div className="flex-1 h-full relative flex flex-col overflow-hidden min-w-0">
          <div className="flex-1 w-full h-full relative overflow-hidden">
            <MarsTrekMap
              activeMapMode={activeMapMode}
              layerOpacities={layerOpacities}
              activeTargetId={activeTargetId}
              onSelectTarget={handleSelectTarget}
              activeRoutePoints={activeRoutePoints}
              flyToRouteTrigger={flyToRouteTrigger}
              isMapClickWaypointMode={isMapClickWaypointMode}
              onMapClickAddWaypoint={handleMapClickAddWaypoint}
              hoveredTraversePoint={hoveredTraversePoint}
            />

            {/* Floating Left Edge Slide Handle (when Planner Taskbar is slid closed) */}
            {!isLeftDrawerOpen && (
              <button
                type="button"
                onClick={() => setIsLeftDrawerOpen(true)}
                title="Slide Planner Taskbar Open"
                className="absolute top-[35%] -translate-y-1/2 left-0 z-[1000] bg-white/95 hover:bg-white text-slate-700 hover:text-terracotta-700 border border-l-0 border-slate-300 rounded-r-xl px-1.5 py-3.5 shadow-panel flex flex-col items-center space-y-1.5 transition-all duration-200 group backdrop-blur-sm"
              >
                <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                <span className="[writing-mode:vertical-rl] rotate-180 text-[10px] font-mono font-bold tracking-widest uppercase">
                  Planner
                </span>
              </button>
            )}

            {/* Floating Right Edge Slide Handle (when Target Dossier is slid closed) */}
            {activeTarget && !isRightDrawerOpen && (
              <button
                type="button"
                onClick={() => setIsRightDrawerOpen(true)}
                title={`Slide ${activeTarget.num} Dossier Open`}
                className="absolute top-[35%] -translate-y-1/2 right-0 z-[1000] bg-white/95 hover:bg-white text-slate-700 hover:text-terracotta-700 border border-r-0 border-slate-300 rounded-l-xl px-1.5 py-3.5 shadow-panel flex flex-col items-center space-y-1.5 transition-all duration-200 group backdrop-blur-sm"
              >
                <ChevronLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
                <span className="[writing-mode:vertical-rl] text-[10px] font-mono font-bold tracking-widest uppercase">
                  {activeTarget.num} Dossier
                </span>
              </button>
            )}
          </div>

          {/* Collapsible Bottom Drawer: Along-Track Elevation Profile */}
          <ElevationProfileDrawer
            onHoverPoint={setHoveredTraversePoint}
            hoveredPoint={hoveredTraversePoint}
            onSelectTarget={handleSelectTarget}
            activeRoutePoints={activeRoutePoints}
          />
        </div>

        {/* Right Slide-over Drawer: 8-Part Evidence Chain Card */}
        <TargetEvidenceCard
          target={activeTarget}
          isOpen={isRightDrawerOpen}
          onToggleOpen={() => setIsRightDrawerOpen(prev => !prev)}
          onClose={() => {
            setIsRightDrawerOpen(false);
            setActiveTargetId(null);
          }}
          onAddTargetToRoute={handleAddTargetToRoute}
        />
      </main>

      {/* Environmental & Radiation Honesty Modal */}
      <EnvHonestyModal
        isOpen={isEnvHonestyOpen}
        onClose={() => setIsEnvHonestyOpen(false)}
        sepAlertActive={sepAlertActive}
        onTriggerSepAlert={() => setSepAlertActive(true)}
        onResetSepAlert={() => setSepAlertActive(false)}
      />
    </div>
  );
}
