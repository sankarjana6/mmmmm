/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion } from "motion/react";
import { SeatType, SeatStatus, SeatLayoutItem, UserCategory } from "../types";
import { Armchair, ShieldCheck, Heart, User, Sparkles, AlertTriangle, Flag, ZoomIn, ZoomOut, Maximize, Move } from "lucide-react";

interface SeatGridProps {
  mode: "client" | "designer" | "bulk-ops" | "admin-live";
  layoutItems: SeatLayoutItem[];
  rowsConfig: { [rowLabel: string]: UserCategory };
  activeHolds?: { [seatId: string]: { status: SeatStatus; customerCategory?: UserCategory; lockedBySession?: string } };
  highlightedType?: string; // Legend highlighted status or type
  onSeatClick?: (seat: SeatLayoutItem) => void;
  // Designer props
  onUpdateLayout?: (newItems: SeatLayoutItem[]) => void;
  selectedSeats?: string[]; // for bulk ops or multi-select
  onSelectSeat?: (seatId: string) => void;
  screenPosition?: { x: number; y: number; width: number };
  onUpdateScreenPosition?: (screenPos: { x: number; y: number; width: number }) => void;
  isSeatDisabled?: (seat: SeatLayoutItem) => boolean;
  reservedSeats?: string[];
  // Rotation override props
  rotation?: 0 | 180;
  onRotationChange?: (rotation: 0 | 180) => void;
  hideRotationControls?: boolean;
  settings?: any;
}

export default function SeatGrid({
  mode,
  layoutItems,
  rowsConfig,
  activeHolds = {},
  highlightedType,
  onSeatClick,
  onUpdateLayout,
  selectedSeats = [],
  onSelectSeat,
  screenPosition = { x: 100, y: 600, width: 600 },
  onUpdateScreenPosition,
  isSeatDisabled,
  reservedSeats = [],
  rotation: propRotation,
  onRotationChange,
  hideRotationControls = true,
  settings
}: SeatGridProps) {
  const [draggedSeatId, setDraggedSeatId] = useState<string | null>(null);

  // Zoom is removed as requested by the user. Standard scale factor remains constant at 1.0.
  const scale = 1.0;
  const pan = { x: 0, y: 0 };
  
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const hasDraggedRef = React.useRef(false); // Always false now since we removed panning
  
  const [localRotation, setLocalRotation] = useState<0 | 180>(0);
  const rotation = propRotation !== undefined ? propRotation : localRotation;
  const setRotation = onRotationChange || setLocalRotation;

  // Dynamic container width and viewport height tracking
  const [containerWidth, setContainerWidth] = useState<number>(850);
  const [viewportHeight, setViewportHeight] = useState<number>(
    typeof window !== "undefined" ? window.innerHeight : 800
  );

  React.useEffect(() => {
    if (!wrapperRef.current) return;
    const updateSize = () => {
      if (wrapperRef.current) {
        setContainerWidth(wrapperRef.current.getBoundingClientRect().width);
      }
      setViewportHeight(window.innerHeight);
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    window.addEventListener("orientationchange", updateSize);
    return () => {
      window.removeEventListener("resize", updateSize);
      window.removeEventListener("orientationchange", updateSize);
    };
  }, []);

  // Compute actual dynamic bounds of the auditorium layout elements (seats & screen)
  const seatXs = layoutItems.map((s) => s.x);
  const seatYs = layoutItems.map((s) => s.y);

  const minSeatX = seatXs.length > 0 ? Math.min(...seatXs) : 0;
  const maxSeatX = seatXs.length > 0 ? Math.max(...seatXs) : 800;
  const minSeatY = seatYs.length > 0 ? Math.min(...seatYs) : 0;
  const maxSeatY = seatYs.length > 0 ? Math.max(...seatYs) : 550;

  // Determine screen type (Mobile / Tablet / Desktop)
  const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
  const isTablet = typeof window !== "undefined" && window.innerWidth >= 640 && window.innerWidth < 1024;

  // Set balanced padding/margins on all four sides to maintain layout symmetry
  // Specifically increase left padding (leftMargin) to prevent row category labels from being cropped
  const leftMargin = isMobile ? 65 : 95;
  const paddingX = isMobile ? 80 : 100; // Increased to ensure row labels don't crop when rotated 180 degrees
  const paddingY = isMobile ? 25 : 45;

  const minX = Math.min(minSeatX, screenPosition.x) - leftMargin;
  const maxX = Math.max(maxSeatX + 42, screenPosition.x + screenPosition.width) + paddingX;
  const minY = Math.min(minSeatY, screenPosition.y, 40) - paddingY;
  // Expand maxY to accommodate the visual top-spacing offset of 40px for the screen
  const maxY = Math.max(maxSeatY + 46, screenPosition.y + 15) + paddingY + 40;

  const virtualWidth = maxX - minX;
  const virtualHeight = maxY - minY;

  // Calculate available height based on screen size
  let availableHeight = 600; // default safe fallback
  if (typeof window !== "undefined") {
    if (isMobile) {
      if (mode === "admin-live") {
        // Optimize height of the live seat booker on mobile to be tall enough to be clear
        availableHeight = 360;
      } else {
        // Reserve space for back button, PWA header, hold countdown, and checkout drawer
        availableHeight = Math.max(260, viewportHeight - 280);
      }
    } else if (isTablet) {
      // Tablets can be slightly taller
      availableHeight = Math.max(380, viewportHeight - 300);
    } else {
      // Desktop
      availableHeight = Math.max(480, viewportHeight - 330);
    }
  }

  // Calculate scale factor to perfectly fit both the container width and available screen height
  const scaleX = (containerWidth - 8) / virtualWidth;
  const scaleY = (availableHeight - 8) / virtualHeight;
  
  // Cap fitScale at 1.0 on desktop so it doesn't get overly enlarged, but let it scale down fully
  const fitScale = Math.min(1.0, scaleX, scaleY);

  const getVisualY = (y: number, height: number = 0) => {
    return (maxY + minY) - y - height;
  };


  // Helper to resolve seat status in Client Mode
  const getSeatStatus = (seat: SeatLayoutItem): SeatStatus => {
    const hold = activeHolds[seat.id];
    if (hold) {
      if (hold.status === SeatStatus.BOOKED) return SeatStatus.BOOKED;
      if (hold.status === SeatStatus.LOCKED) return SeatStatus.LOCKED;
      if (hold.status === SeatStatus.MAINTENANCE) return SeatStatus.MAINTENANCE;
      if (hold.status === SeatStatus.OUT_OF_SERVICE) return SeatStatus.OUT_OF_SERVICE;
    }
    return SeatStatus.AVAILABLE;
  };

  // Drag handles for seat designer
  const handleDragStart = (e: React.DragEvent, id: string) => {
    if (mode !== "designer") return;
    setDraggedSeatId(id);
    e.dataTransfer.setData("text/plain", id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (mode !== "designer") return;
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    if (mode !== "designer" || !draggedSeatId || !onUpdateLayout) return;
    e.preventDefault();
    const container = e.currentTarget.getBoundingClientRect();
    const containerWidthVal = container.width;
    const containerHeightVal = container.height;

    const renderedWidth = virtualWidth * fitScale;
    const renderedHeight = virtualHeight * fitScale;
    const leftOffset = (containerWidthVal - renderedWidth) / 2;
    const topOffset = (containerHeightVal - renderedHeight) / 2;

    let innerX = (e.clientX - container.left - leftOffset) / fitScale;
    let innerY = (e.clientY - container.top - topOffset) / fitScale;

    if (rotation === 180) {
      innerX = virtualWidth - innerX;
      innerY = virtualHeight - innerY;
    }

    // Invert dropped Y coordinate because of default visual layout inversion
    innerY = virtualHeight - innerY;

    const layoutX = innerX + minX - 21; // Center offset of seat
    const layoutY = innerY + minY - 23;

    // Grid snap 10px
    const snappedX = Math.round(layoutX / 10) * 10;
    const snappedY = Math.round(layoutY / 10) * 10;

    const updated = layoutItems.map((item) => {
      if (item.id === draggedSeatId) {
        return { ...item, x: Math.max(20, snappedX), y: Math.max(40, snappedY) };
      }
      return item;
    });
    onUpdateLayout(updated);
    setDraggedSeatId(null);
  };

  // Render icons corresponding to Seat Type
  const renderSeatIcon = (seat: SeatLayoutItem, status: SeatStatus, isDimmed: boolean, isDisabled?: boolean, isReserved?: boolean) => {
    const isSelected = selectedSeats.includes(seat.id);
    let colorClass = "text-red-500 hover:text-red-400 hover:scale-110";
    let customStyle: React.CSSProperties | undefined = undefined;

    if (isReserved) {
      colorClass = "text-slate-600 opacity-50 cursor-not-allowed select-none";
    } else if (isDisabled) {
      colorClass = "text-slate-700 cursor-not-allowed opacity-30 select-none";
    } else if (status === SeatStatus.BOOKED) {
      colorClass = "text-slate-700 cursor-not-allowed opacity-30 select-none";
    } else if (status === SeatStatus.LOCKED) {
      colorClass = "";
      customStyle = { color: "#8B4513" }; // Chocolate brown
    } else if (status === SeatStatus.MAINTENANCE) {
      colorClass = "text-slate-700 cursor-not-allowed opacity-30 select-none";
    } else if (status === SeatStatus.OUT_OF_SERVICE) {
      colorClass = "text-slate-700 cursor-not-allowed opacity-30 select-none";
    }

    if (isSelected && !isDisabled) {
      colorClass = "text-emerald-500 scale-110 ring-2 ring-emerald-500 rounded-lg p-0.5";
      customStyle = undefined;
    }

    if (isDimmed && !isDisabled) {
      colorClass += " opacity-25";
    }

    const baseIconSize = seat.seatType === SeatType.COUPLE ? 30 : (isMobile ? 25 : 22);
    const size = baseIconSize * scale;

    switch (seat.seatType) {
      case SeatType.BLOCKED:
        return <AlertTriangle size={size} className="text-slate-600 opacity-60" id={`seat-${seat.id}`} />;
      case SeatType.AISLE:
        return <div className="border-b border-slate-700 border-dashed opacity-40" style={{ width: `${24 * scale}px`, height: `${24 * scale}px` }} id={`seat-${seat.id}`} />;
      default:
        return <Armchair size={size} className={`${colorClass} transition-all duration-200`} style={customStyle} id={`seat-${seat.id}`} />;
    }
  };

  // Check if this seat matches the selected highlight from Legend
  const isSeatDimmed = (seat: SeatLayoutItem, status: SeatStatus): boolean => {
    if (!highlightedType) return false;

    // Checking category or status
    const category = rowsConfig[seat.rowLabel];
    const upperHighlight = highlightedType.toUpperCase();

    if (upperHighlight === UserCategory.OFFICER && category === UserCategory.OFFICER) return false;
    if (upperHighlight === UserCategory.JCO && category === UserCategory.JCO) return false;
    if (upperHighlight === UserCategory.OR && category === UserCategory.OR) return false;

    if (upperHighlight === "VIP" && seat.seatType === SeatType.VIP) return false;
    if (upperHighlight === "PREMIUM" && seat.seatType === SeatType.PREMIUM) return false;
    if (upperHighlight === "COUPLE" && seat.seatType === SeatType.COUPLE) return false;
    if (upperHighlight === "WHEELCHAIR" && seat.seatType === SeatType.WHEELCHAIR) return false;

    if (upperHighlight === "BOOKED" && status === SeatStatus.BOOKED) return false;
    if (upperHighlight === "HELD" && status === SeatStatus.LOCKED) return false;
    if (upperHighlight === "MAINTENANCE" && status === SeatStatus.MAINTENANCE) return false;
    if (upperHighlight === "AVAILABLE" && status === SeatStatus.AVAILABLE) return false;

    return true;
  };

  return (
    <div
      ref={wrapperRef}
      className="relative bg-slate-950 border border-slate-800 rounded-xl overflow-hidden select-none transition-all duration-300 touch-none flex justify-center items-center w-full"
      style={{
        height: `${virtualHeight * fitScale}px`,
        width: "100%",
        touchAction: "none"
      }}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      id="seat-grid-canvas"
    >
      {/* Floating View Controls */}
      {!hideRotationControls && (
        <div 
          className="absolute top-3 right-3 z-30 flex items-center bg-slate-900/90 border border-white/10 rounded-xl p-1 shadow-lg backdrop-blur-md"
          id="rotation-view-controls"
        >
          <button
            type="button"
            onClick={() => setRotation(rotation === 180 ? 0 : 180)}
            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer select-none ${
              rotation === 180
                ? "bg-indigo-600 text-white shadow shadow-indigo-600/30"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
            id="btn-rotation-180"
          >
            Rotate 180°
          </button>
        </div>
      )}

      {/* Grid Canvas Items with fitScale Transform and 180° visual rotation support */}
      <div 
        className="relative shrink-0"
        style={{
          width: `${virtualWidth}px`,
          height: `${virtualHeight}px`,
          transform: `scale(${fitScale}) rotate(${rotation}deg)`,
          transformOrigin: "center center"
        }}
      >


        {/* Visual Screen Indicator inside grid coordinate frame */}
        <div
          className="absolute flex flex-col items-center justify-center"
          style={{
            left: `${screenPosition.x - minX}px`,
            top: `${getVisualY(screenPosition.y, 10) - minY - 40}px`, // Offset visually upwards to add spacing
            width: `${screenPosition.width}px`
          }}
          id="projector-screen-element"
        >
          <div className="w-full h-2.5 bg-gradient-to-r from-blue-900 via-cyan-400 to-blue-900 rounded-full shadow-[0_0_15px_rgba(34,211,238,0.5)]" />
          <span 
            className="text-[10px] font-mono tracking-[0.3em] uppercase text-cyan-400/80 mt-1 inline-block text-center"
            style={{ transform: rotation === 180 ? "rotate(180deg)" : "none" }}
          >
            PROJECTOR SCREEN
          </span>

          {/* Admin screen resizer handle */}
          {mode === "designer" && onUpdateScreenPosition && (
            <div className="flex gap-2 mt-2">
              <button
                onClick={(e) => { e.stopPropagation(); onUpdateScreenPosition({ ...screenPosition, x: Math.max(0, screenPosition.x - 20) }) }}
                className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded hover:bg-slate-700"
              >
                ← Left
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onUpdateScreenPosition({ ...screenPosition, width: Math.max(100, screenPosition.width - 40) }) }}
                className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded hover:bg-slate-700"
              >
                Narrow
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onUpdateScreenPosition({ ...screenPosition, width: Math.min(1000, screenPosition.width + 40) }) }}
                className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded hover:bg-slate-700"
              >
                Widen
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onUpdateScreenPosition({ ...screenPosition, x: Math.min(1000, screenPosition.x + 20) }) }}
                className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded hover:bg-slate-700"
              >
                Right →
              </button>
            </div>
          )}
        </div>

        {layoutItems.map((seat) => {
          const status = getSeatStatus(seat);
          const dimmed = isSeatDimmed(seat, status);
          const isAisle = seat.seatType === SeatType.AISLE;
          const isSelected = selectedSeats.includes(seat.id);
          const isReserved = reservedSeats.includes(seat.id);

          const isDisabled = (mode === "client" && (
            status === SeatStatus.BOOKED ||
            status === SeatStatus.MAINTENANCE ||
            status === SeatStatus.OUT_OF_SERVICE ||
            isReserved ||
            (isSeatDisabled && isSeatDisabled(seat))
          ));

          return (
            <motion.div
              key={seat.id}
              className={`absolute flex flex-col items-center justify-center p-1 rounded-md transition-all ${
                isDisabled && !isReserved
                  ? "opacity-30 cursor-not-allowed select-none bg-transparent"
                  : isReserved
                  ? "opacity-100 cursor-not-allowed select-none bg-transparent"
                  : mode === "designer" 
                  ? "cursor-grab active:cursor-grabbing hover:bg-slate-900/50" 
                  : "cursor-pointer hover:bg-white/5"
              }`}
              style={{
                left: `${seat.x - minX}px`,
                top: `${getVisualY(seat.y, 46) - minY}px`,
                width: `${42 * scale}px`,
                height: `${46 * scale}px`
              }}
              draggable={mode === "designer"}
              onDragStart={(e) => handleDragStart(e, seat.id)}
              onClick={() => {
                if (isDisabled && !isReserved) return; // Prevent seat selection if disabled
                if (isReserved && mode === "client") return; // Client cannot select reserved seats
                if (hasDraggedRef.current) return; // Prevent seat selection while panning
                
                if (mode === "designer" || mode === "bulk-ops") {
                  if (onSelectSeat) onSelectSeat(seat.id);
                } else if (mode === "admin-live") {
                  if (onSeatClick) onSeatClick(seat);
                } else {
                  if (onSeatClick && status !== SeatStatus.BOOKED && status !== SeatStatus.MAINTENANCE && status !== SeatStatus.OUT_OF_SERVICE && !isReserved) {
                    onSeatClick(seat);
                  }
                }
              }}
              whileTap={
                !isDisabled && mode !== "designer" && status !== SeatStatus.BOOKED && status !== SeatStatus.MAINTENANCE && status !== SeatStatus.OUT_OF_SERVICE && !isReserved
                  ? { scale: 0.82, transition: { type: "spring", stiffness: 600, damping: 15 } }
                  : undefined
              }
              animate={
                !isDisabled && isSelected 
                  ? { scale: [1, 1.28, 0.95, 1.05, 1], transition: { duration: 0.35, ease: "easeInOut" } }
                  : { scale: 1 }
              }
              title={`${seat.rowLabel}-${seat.colIndex} (${seat.seatType})`}
              id={`canvas-seat-container-${seat.id}`}
            >
              <div
                className="w-full h-full flex flex-col items-center justify-center relative"
                style={{
                  transform: rotation === 180 ? "rotate(180deg)" : "none"
                }}
              >
                {renderSeatIcon(seat, status, dimmed, isDisabled, isReserved)}

                {/* Display "RESERVED" text badge directly on top of reserved seats */}
                {isReserved && !isAisle && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                    <span className="bg-red-600 text-white font-black text-[7px] px-1 py-0.5 rounded shadow-[0_0_8px_rgba(239,68,68,0.8)] border border-red-400 uppercase tracking-tighter whitespace-nowrap leading-none scale-90">
                      RESERVED
                    </span>
                  </div>
                )}

                {/* Small red flag icon for reserved seats */}
                {status === SeatStatus.LOCKED && !isReserved && !isAisle && (
                  <div className="absolute top-0 right-0.5 text-red-500 z-10 animate-pulse pointer-events-none">
                    <Flag size={Math.max(6, Math.round(9 * scale))} className="fill-red-500 text-red-500" />
                  </div>
                )}

                {/* Row Label Indicator on Seat */}
                {!isAisle && (
                  <span 
                    className={`font-mono font-bold tracking-tighter mt-0.5 ${dimmed || (isDisabled && !isReserved) ? "opacity-30" : "text-white"}`} 
                    style={{ fontSize: isMobile ? "10.5px" : `${Math.max(7, 9 * scale)}px` }}
                  >
                    {seat.colIndex}
                  </span>
                )}
              </div>
            </motion.div>
          );
        })}

        {/* Row Header Labels aligned with row seats */}
        {Object.keys(rowsConfig).map((row, idx) => {
          const rowSeats = layoutItems.filter((s) => s.rowLabel === row);
          if (rowSeats.length === 0) return null;
          const avgRowY = rowSeats.reduce((acc, s) => acc + s.y, 0) / rowSeats.length;
          const minRowX = Math.min(...rowSeats.map((s) => s.x));
          const maxRowX = Math.max(...rowSeats.map((s) => s.x));

          const cat = rowsConfig[row];

          let colorClass = "text-slate-400";
          if (cat === UserCategory.OFFICER) colorClass = "text-cyan-400 border border-cyan-800/30 bg-cyan-950/20";
          else if (cat === UserCategory.JCO) colorClass = "text-emerald-400 border border-emerald-800/30 bg-emerald-950/20";
          else if (cat === UserCategory.OR) colorClass = "text-slate-300 border border-slate-800 bg-slate-900/40";

          // If rotated 180, we want the label to appear on the visual left.
          // Visual left when rotated 180 is the virtual right. 
          const leftPos = rotation === 180 ? maxRowX - minX + 50 : minRowX - minX - 58;

          return (
            <div
              key={`row-header-${row}`}
              className={`absolute px-2 py-0.5 rounded text-[10px] font-bold font-mono ${colorClass} shadow-sm`}
              style={{
                left: `${leftPos}px`,
                top: `${getVisualY(avgRowY, 20) - minY + 10}px`,
                transform: rotation === 180 ? "rotate(180deg)" : "none"
              }}
              id={`row-header-label-${row}`}
            >
              {cat}
            </div>
          );
        })}
      </div>
    </div>
  );
}
