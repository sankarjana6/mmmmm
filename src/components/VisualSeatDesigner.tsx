import React, { useState, useEffect, useRef } from "react";
import { SeatLayoutItem, SeatType, UserCategory, SeatLayoutVersion, LayoutStatus } from "../types";
import { Plus, Trash2, Undo, Redo, ZoomIn, ZoomOut, Save, Copy, Hand, MousePointer2 } from "lucide-react";
import { Armchair, AlertTriangle } from "lucide-react";

interface VisualSeatDesignerProps {
  initialLayout: SeatLayoutVersion;
  onPublish: (layout: SeatLayoutVersion) => void;
  currentUser: string;
}

export const VisualSeatDesigner: React.FC<VisualSeatDesignerProps> = ({
  initialLayout,
  onPublish,
  currentUser
}) => {
  // State
  const [items, setItems] = useState<SeatLayoutItem[]>(initialLayout.layoutItems || []);
  const [rowsConfig, setRowsConfig] = useState<{ [rowLabel: string]: UserCategory }>(initialLayout.rowsConfig || {});
  
  // History for Undo/Redo
  const [history, setHistory] = useState<{ items: SeatLayoutItem[], config: { [key: string]: UserCategory } }[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  
  const [scale, setScale] = useState(1);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [draggedSeat, setDraggedSeat] = useState<string | null>(null);
  
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });
  
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveHistory(items, rowsConfig);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveHistory = (newItems: SeatLayoutItem[], newConfig: { [key: string]: UserCategory }) => {
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ items: [...newItems], config: { ...newConfig } });
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setItems(history[historyIndex - 1].items);
      setRowsConfig(history[historyIndex - 1].config);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setItems(history[historyIndex + 1].items);
      setRowsConfig(history[historyIndex + 1].config);
    }
  };

  const handleAddSeat = () => {
    // Determine a new seat position
    const rowLabels = Object.keys(rowsConfig).sort();
    const targetRow = rowLabels[rowLabels.length - 1] || "A";
    
    if (!rowsConfig[targetRow]) {
      setRowsConfig({ ...rowsConfig, [targetRow]: UserCategory.OR });
    }
    
    const rowSeats = items.filter(s => s.rowLabel === targetRow);
    const maxCol = rowSeats.length > 0 ? Math.max(...rowSeats.map(s => s.colIndex)) : 0;
    
    const newSeat: SeatLayoutItem = {
      id: `${targetRow}-${maxCol + 1}-${Date.now()}`,
      rowLabel: targetRow,
      colIndex: maxCol + 1,
      seatType: SeatType.REGULAR,
      x: 100 + maxCol * 50,
      y: 200 + rowLabels.indexOf(targetRow) * 60
    };
    
    const newItems = [...items, newSeat];
    setItems(newItems);
    saveHistory(newItems, rowsConfig);
  };

  const handleDeleteSeat = () => {
    if (selectedSeatIds.length === 0) return;
    const newItems = items.filter(s => !selectedSeatIds.includes(s.id));
    setItems(newItems);
    setSelectedSeatIds([]);
    saveHistory(newItems, rowsConfig);
  };
  
    const handleAddAisle = () => {
    // Add an aisle marker next to the last row
    const rowLabels = Object.keys(rowsConfig).sort();
    const targetRow = rowLabels[rowLabels.length - 1] || "A";
    
    if (!rowsConfig[targetRow]) {
      setRowsConfig({ ...rowsConfig, [targetRow]: UserCategory.OR });
    }
    
    const rowSeats = items.filter(s => s.rowLabel === targetRow);
    const maxCol = rowSeats.length > 0 ? Math.max(...rowSeats.map(s => s.colIndex)) : 0;
    
    const newAisle = {
      id: `${targetRow}-${maxCol + 1}-${Date.now()}`,
      rowLabel: targetRow,
      colIndex: maxCol + 1,
      seatType: SeatType.AISLE,
      x: 100 + maxCol * 50,
      y: 200 + rowLabels.indexOf(targetRow) * 60
    };
    
    const newItems = [...items, newAisle];
    setItems(newItems);
    saveHistory(newItems, rowsConfig);
  };
  
const handleAddRow = () => {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const existing = Object.keys(rowsConfig);
    const nextLetter = letters.find(l => !existing.includes(l)) || `R${Date.now()}`;
    
    const newConfig = { ...rowsConfig, [nextLetter]: UserCategory.OR };
    const newItems = [...items];
    const yOffset = 200 + existing.length * 60;
    
    for (let c = 1; c <= 10; c++) {
      newItems.push({
        id: `${nextLetter}-${c}-${Date.now()}`,
        rowLabel: nextLetter,
        colIndex: c,
        seatType: SeatType.REGULAR,
        x: 100 + (c - 1) * 50,
        y: yOffset
      });
    }
    
    setRowsConfig(newConfig);
    setItems(newItems);
    saveHistory(newItems, newConfig);
  };

  const handleDeleteRow = () => {
    if (selectedSeatIds.length === 0) return;
    const seatsToDelete = items.filter(s => selectedSeatIds.includes(s.id));
    const rowsToDelete = Array.from(new Set(seatsToDelete.map(s => s.rowLabel)));
    
    const newItems = items.filter(s => !rowsToDelete.includes(s.rowLabel));
    const newConfig = { ...rowsConfig };
    rowsToDelete.forEach(r => delete newConfig[r as string]);
    
    setItems(newItems);
    setRowsConfig(newConfig);
    setSelectedSeatIds([]);
    saveHistory(newItems, newConfig);
  };
  
  const handleDuplicateRow = () => {
    if (selectedSeatIds.length === 0) return;
    const selectedRows = Array.from(new Set(items.filter(s => selectedSeatIds.includes(s.id)).map(s => s.rowLabel)));
    if (selectedRows.length === 0) return;
    
    const rowToDuplicate = selectedRows[0] as string; // just do one for now
    
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    const existing = Object.keys(rowsConfig);
    const nextLetter = letters.find(l => !existing.includes(l)) || `R${Date.now()}`;
    
    const newConfig = { ...rowsConfig, [nextLetter]: rowsConfig[rowToDuplicate] };
    const newItems = [...items];
    
    const seatsToDuplicate = items.filter(s => s.rowLabel === rowToDuplicate);
    seatsToDuplicate.forEach(s => {
      newItems.push({
        ...s,
        id: `${nextLetter}-${s.colIndex}-${Date.now()}`,
        rowLabel: nextLetter,
        y: s.y + 60
      });
    });
    
    setRowsConfig(newConfig);
    setItems(newItems);
    saveHistory(newItems, newConfig);
  };
  
  const handleMouseDown = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (e.shiftKey) {
      if (selectedSeatIds.includes(id)) {
        setSelectedSeatIds(selectedSeatIds.filter(s => s !== id));
      } else {
        setSelectedSeatIds([...selectedSeatIds, id]);
      }
    } else {
      if (!selectedSeatIds.includes(id)) {
        setSelectedSeatIds([id]);
      }
      setDraggedSeat(id);
    }
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current) {
      setSelectedSeatIds([]);
      setIsPanning(true);
      setStartPan({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - startPan.x,
        y: e.clientY - startPan.y
      });
      return;
    }
    
    if (draggedSeat && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left - pan.x) / scale - 20; // center offset
      const y = (e.clientY - rect.top - pan.y) / scale - 20;
      
      // Snapping to 10px grid
      const snappedX = Math.round(x / 10) * 10;
      const snappedY = Math.round(y / 10) * 10;
      
      const newItems = items.map(item => {
        if (selectedSeatIds.includes(item.id)) {
          // If we drag a group, we should calculate offset, but for simplicity we only drag one or snap all to same?
          // Let's just drag the primary one properly, others move relative.
          if (item.id === draggedSeat) {
             return { ...item, x: snappedX, y: snappedY };
          } else {
             // For multiple drag, we need relative offsets. 
             // To keep it simple, we just update the dragged one if dragging single.
             // If multiple are selected but we are dragging one, we calculate delta.
          }
        }
        return item;
      });
      setItems(newItems);
    }
  };
  
  // Real multi-drag support
  const [dragStartPos, setDragStartPos] = useState<{x: number, y: number} | null>(null);
  const [initialItemsForDrag, setInitialItemsForDrag] = useState<SeatLayoutItem[]>([]);
  
  const handleDragStart = (e: React.MouseEvent, id: string) => {
     e.stopPropagation();
     if (!selectedSeatIds.includes(id)) {
       setSelectedSeatIds([id]);
     }
     setDraggedSeat(id);
     if (canvasRef.current) {
       const rect = canvasRef.current.getBoundingClientRect();
       setDragStartPos({
         x: (e.clientX - rect.left - pan.x) / scale,
         y: (e.clientY - rect.top - pan.y) / scale
       });
       setInitialItemsForDrag([...items]);
     }
  };

  const handleDragMove = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({
        x: e.clientX - startPan.x,
        y: e.clientY - startPan.y
      });
      return;
    }

    if (draggedSeat && dragStartPos && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const currentX = (e.clientX - rect.left - pan.x) / scale;
      const currentY = (e.clientY - rect.top - pan.y) / scale;
      
      const deltaX = Math.round((currentX - dragStartPos.x) / 10) * 10;
      const deltaY = Math.round((currentY - dragStartPos.y) / 10) * 10;
      
      const newItems = initialItemsForDrag.map(item => {
        if (selectedSeatIds.includes(item.id)) {
           return {
             ...item,
             x: item.x + deltaX,
             y: item.y + deltaY
           };
        }
        return item;
      });
      setItems(newItems);
    }
  };

  const handleDragEnd = () => {
    if (draggedSeat) {
      setDraggedSeat(null);
      setDragStartPos(null);
      saveHistory(items, rowsConfig);
    }
    if (isPanning) {
      setIsPanning(false);
    }
  };
  
  const handleRowCategoryChange = (rowLabel: string, category: UserCategory) => {
    const newConfig = { ...rowsConfig, [rowLabel]: category };
    setRowsConfig(newConfig);
    saveHistory(items, newConfig);
  };
  
  // Re-numbering based on visual x position
  const renumberSeats = () => {
    const newItems = [...items];
    const rows = Array.from(new Set(newItems.map(s => s.rowLabel)));
    rows.forEach(row => {
      const rowSeats = newItems.filter(s => s.rowLabel === row).sort((a, b) => a.x - b.x);
      rowSeats.forEach((seat, idx) => {
        const itemIdx = newItems.findIndex(i => i.id === seat.id);
        if (itemIdx >= 0) {
          newItems[itemIdx].colIndex = idx + 1;
        }
      });
    });
    setItems(newItems);
    saveHistory(newItems, rowsConfig);
  };
  
  const handlePublish = () => {
    renumberSeats();
    
    const newLayout: SeatLayoutVersion = {
      ...initialLayout,
      status: LayoutStatus.PUBLISHED,
      layoutItems: items,
      rowsConfig: rowsConfig,
      approvalHistory: [
        ...(initialLayout.approvalHistory || []),
        {
          status: LayoutStatus.PUBLISHED,
          actor: currentUser,
          comment: "Officially published visual grid.",
          timestamp: new Date().toISOString()
        }
      ]
    };
    onPublish(newLayout);
  };
  
  // Render row indicators (only categories)
  const renderRowIndicators = () => {
    const rows = Array.from(new Set(items.map(s => s.rowLabel)));
    return rows.map(rowLabelVal => { const rowLabel = rowLabelVal as string;
      const rowSeats = items.filter(s => s.rowLabel === rowLabel);
      if (rowSeats.length === 0) return null;
      
      const avgY = rowSeats.reduce((acc, s) => acc + s.y, 0) / rowSeats.length;
      const minX = Math.min(...rowSeats.map(s => s.x));
      
      return (
        <div 
          key={rowLabel}
          style={{
            position: 'absolute',
            top: avgY + 10,
            left: minX - 80,
            width: '60px'
          }}
          className="flex items-center"
        >
          <select 
            value={rowsConfig[rowLabel] || UserCategory.OR}
            onChange={(e) => handleRowCategoryChange(rowLabel, e.target.value as UserCategory)}
            className="w-full bg-slate-900 border border-white/20 rounded text-[10px] text-white p-1 font-bold outline-none cursor-pointer"
          >
            <option value={UserCategory.OFFICER}>OFFRS</option>
            <option value={UserCategory.JCO}>JCOS</option>
            <option value={UserCategory.OR}>ORS</option>
            <option value={UserCategory.AV}>AV</option>
          </select>
        </div>
      );
    });
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Toolbar */}
      <div className="bg-slate-900 border border-white/10 p-3 rounded-xl shadow flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button onClick={handleAddSeat} className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-lg text-xs flex items-center gap-1 transition-all">
            <Plus size={14} /> Add Seat
          </button>
          <button onClick={handleAddAisle} className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-lg text-xs flex items-center gap-1 transition-all">
            <Plus size={14} /> Add Aisle
          </button>
          <button onClick={handleAddRow} className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-lg text-xs flex items-center gap-1 transition-all">
            <Plus size={14} /> Add Row
          </button>
          <button onClick={handleDuplicateRow} disabled={selectedSeatIds.length === 0} className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-lg text-xs flex items-center gap-1 transition-all disabled:opacity-30">
            <Copy size={14} /> Duplicate Row
          </button>
          <button onClick={handleDeleteSeat} disabled={selectedSeatIds.length === 0} className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold rounded-lg text-xs flex items-center gap-1 transition-all disabled:opacity-30">
            <Trash2 size={14} /> Delete Selected
          </button>
          <button onClick={handleDeleteRow} disabled={selectedSeatIds.length === 0} className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold rounded-lg text-xs flex items-center gap-1 transition-all disabled:opacity-30">
            <Trash2 size={14} /> Delete Row
          </button>
        </div>
        
        <div className="flex items-center gap-2">
          <button onClick={handleUndo} disabled={historyIndex <= 0} className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all disabled:opacity-30">
            <Undo size={16} />
          </button>
          <button onClick={handleRedo} disabled={historyIndex >= history.length - 1} className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all disabled:opacity-30">
            <Redo size={16} />
          </button>
          <div className="w-px h-6 bg-white/10 mx-1"></div>
          <button onClick={() => setScale(s => Math.min(s + 0.1, 2))} className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all">
            <ZoomIn size={16} />
          </button>
          <span className="text-xs text-white font-mono font-bold w-12 text-center">{Math.round(scale * 100)}%</span>
          <button onClick={() => setScale(s => Math.max(s - 0.1, 0.3))} className="p-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all">
            <ZoomOut size={16} />
          </button>
          <button onClick={() => { setPan({x: 0, y: 0}); setScale(1); }} className="px-2 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-[10px] font-bold transition-all">
            Reset View
          </button>
          <div className="w-px h-6 bg-white/10 mx-1"></div>
          <button onClick={handlePublish} className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black rounded-lg text-xs flex items-center gap-1 transition-all shadow shadow-emerald-500/20">
            <Save size={14} /> Publish Seat Layout
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div 
        className="flex-1 bg-slate-950 border border-white/10 rounded-xl overflow-hidden relative cursor-grab active:cursor-grabbing"
        ref={canvasRef}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleDragMove}
        onMouseUp={handleDragEnd}
        onMouseLeave={handleDragEnd}
        style={{ minHeight: '600px' }}
      >
        <div 
          style={{ 
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transformOrigin: '0 0',
            width: '100%',
            height: '100%',
            position: 'absolute'
          }}
        >
          {/* Grid lines for alignment */}
          <div className="absolute inset-0" style={{
             backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px)',
             backgroundSize: '20px 20px',
             width: '4000px',
             height: '4000px',
             marginLeft: '-1000px',
             marginTop: '-1000px'
          }}></div>

          {/* Projector Screen */}
          <div className="absolute" style={{ top: 50, left: 100, width: '600px' }}>
             <div className="h-2 w-full bg-slate-700 rounded-full shadow-[0_10px_20px_rgba(255,255,255,0.1)]"></div>
             <p className="text-center text-[10px] text-slate-500 font-bold uppercase tracking-[0.5em] mt-2">Projector Screen</p>
          </div>

          {/* Render Row Categories */}
          {renderRowIndicators()}

          {/* Seats */}
          {items.map((seat) => {
            const isSelected = selectedSeatIds.includes(seat.id);
            const isAisle = seat.seatType === SeatType.AISLE;
            return (
              <div
                key={seat.id}
                onMouseDown={(e) => handleDragStart(e, seat.id)}
                className={`absolute transition-colors duration-150 ${isSelected ? 'ring-2 ring-indigo-500 rounded' : ''} ${!isAisle ? 'cursor-pointer hover:scale-110' : 'cursor-pointer opacity-40'}`}
                style={{ 
                  left: seat.x, 
                  top: seat.y,
                  width: '40px',
                  height: '40px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: isSelected ? 10 : 1
                }}
              >
                {isAisle ? (
                  <div className="border-b-2 border-slate-700 border-dashed w-full h-1"></div>
                ) : (
                  <div className="flex flex-col items-center">
                    <Armchair size={24} className={isSelected ? 'text-indigo-400' : 'text-slate-400'} />
                    <span className="text-[8px] font-mono text-slate-500 mt-1">{seat.colIndex}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      
      {/* Live Preview Information */}
      <div className="bg-slate-900 border border-white/10 p-4 rounded-xl shadow">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Live Preview Note</h3>
        <p className="text-[10px] text-slate-400">
          This Visual Designer is the <strong>Single Source of Truth</strong>. Once you click <strong>Publish Seat Layout</strong>, this exact layout geometry, category mappings, and gaps will instantly synchronize across the Live Seat Booker, User Booking UI, and PDF Tickets. 
          Rows are displayed purely as category names (e.g. OFFRS, JCOS) rather than letters, matching the organizational requirements. Gaps left empty are processed correctly as empty space.
        </p>
      </div>
    </div>
  );
};
