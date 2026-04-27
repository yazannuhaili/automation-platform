import { MousePointerClick, Zap } from 'lucide-react';
import type { RefObject, DragEvent, MouseEvent as RMouseEvent } from 'react';
import type { WorkflowNode, Connection, ConnectingState } from '../types';
import { NodeCard } from './NodeCard';
import { NODE_DEFINITIONS, NODE_WIDTH, getInputPortY, getOutputPortY, CANVAS_W, CANVAS_H } from '../constants';

interface WorkflowCanvasProps {
  canvasRef: RefObject<HTMLDivElement>;
  nodes: WorkflowNode[];
  connections: Connection[];
  selectedNodeId: string | null;
  connectingState: ConnectingState | null;
  draggingNodeId: string | null;
  onCanvasDrop: (e: DragEvent<HTMLDivElement>) => void;
  onCanvasMouseMove: (e: RMouseEvent<HTMLDivElement>) => void;
  onCanvasMouseUp: () => void;
  onCanvasClick: () => void;
  onNodeMouseDown: (e: RMouseEvent<HTMLDivElement>, nodeId: string) => void;
  onOutputPortMouseDown: (e: RMouseEvent<HTMLDivElement>, nodeId: string, port: string, fromX: number, fromY: number) => void;
  onInputPortMouseUp: (e: RMouseEvent<HTMLDivElement>, nodeId: string, port: string) => void;
  onNodeSelect: (nodeId: string) => void;
  onDeleteConnection: (connId: string) => void;
}

function getBezierPath(from: { x: number; y: number }, to: { x: number; y: number }): string {
  const dx = Math.abs(to.x - from.x);
  const cpOffset = Math.max(60, dx * 0.5);
  return `M ${from.x} ${from.y} C ${from.x + cpOffset} ${from.y}, ${to.x - cpOffset} ${to.y}, ${to.x} ${to.y}`;
}

export function WorkflowCanvas({
  canvasRef, nodes, connections, selectedNodeId, connectingState, draggingNodeId,
  onCanvasDrop, onCanvasMouseMove, onCanvasMouseUp, onCanvasClick,
  onNodeMouseDown, onOutputPortMouseDown, onInputPortMouseUp, onNodeSelect, onDeleteConnection,
}: WorkflowCanvasProps) {
  const isEmpty = nodes.length === 0;

  const getPortPos = (nodeId: string, port: string, isOutput: boolean) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return { x: 0, y: 0 };
    const def = NODE_DEFINITIONS.find(d => d.type === node.type);
    if (!def) return { x: 0, y: 0 };
    if (isOutput) {
      const idx = Math.max(0, def.outputs.findIndex(out => out.id === port));
      return { x: node.position.x + NODE_WIDTH, y: node.position.y + getOutputPortY(idx) };
    }
    const idx = Math.max(0, def.inputs.findIndex(inp => inp.id === port));
    return { x: node.position.x, y: node.position.y + getInputPortY(idx) };
  };

  return (
    <div
      ref={canvasRef}
      className="flex-1 relative overflow-auto"
      style={{
        cursor: connectingState ? 'crosshair' : 'default',
        background: '#f8fafc',
      }}
      onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
      onDrop={onCanvasDrop}
      onMouseMove={onCanvasMouseMove}
      onMouseUp={onCanvasMouseUp}
      onClick={onCanvasClick}
    >
      {/* Canvas inner (large scrollable area) */}
      <div style={{ position: 'relative', width: CANVAS_W, height: CANVAS_H }}>
        {/* Dot grid */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle, #cbd5e1 1.5px, transparent 1.5px)',
            backgroundSize: '24px 24px',
            backgroundPosition: '0 0',
          }}
        />

        {/* SVG layer for connections */}
        <svg
          className="absolute inset-0 pointer-events-none"
          width={CANVAS_W}
          height={CANVAS_H}
          style={{ overflow: 'visible' }}
        >
          <defs>
            <marker id="arrow-normal" markerWidth="7" markerHeight="5" refX="7" refY="2.5" orient="auto">
              <polygon points="0 0, 7 2.5, 0 5" fill="#94a3b8" />
            </marker>
            <marker id="arrow-hover" markerWidth="7" markerHeight="5" refX="7" refY="2.5" orient="auto">
              <polygon points="0 0, 7 2.5, 0 5" fill="#6366f1" />
            </marker>
          </defs>

          {/* Existing connections */}
          {connections.map(conn => {
            const from = getPortPos(conn.fromNodeId, conn.fromPort, true);
            const to = getPortPos(conn.toNodeId, conn.toPort, false);
            const d = getBezierPath(from, to);
            return (
              <g key={conn.id} className="group pointer-events-auto">
                {/* Hit area */}
                <path d={d} fill="none" strokeWidth={14} stroke="transparent"
                      style={{ cursor: 'pointer' }}
                      onDoubleClick={e => { e.stopPropagation(); onDeleteConnection(conn.id); }} />
                {/* Visual line */}
                <path
                  d={d} fill="none"
                  stroke="#94a3b8" strokeWidth={2} strokeLinecap="round"
                  markerEnd="url(#arrow-normal)"
                  className="group-hover:stroke-indigo-400 transition-colors duration-150"
                  style={{ pointerEvents: 'none' }}
                />
              </g>
            );
          })}

          {/* In-progress connection preview */}
          {connectingState && (
            <path
              d={getBezierPath(
                { x: connectingState.fromX, y: connectingState.fromY },
                { x: connectingState.mouseX, y: connectingState.mouseY },
              )}
              fill="none" stroke="#6366f1" strokeWidth={2}
              strokeDasharray="7 4" strokeLinecap="round"
              style={{ pointerEvents: 'none' }}
            />
          )}
        </svg>

        {/* Node cards */}
        {nodes.map(node => (
          <NodeCard
            key={node.id}
            node={node}
            isSelected={node.id === selectedNodeId}
            isDragging={node.id === draggingNodeId}
            isConnecting={!!connectingState && connectingState.fromNodeId !== node.id}
            onMouseDown={e => onNodeMouseDown(e, node.id)}
            onOutputPortMouseDown={onOutputPortMouseDown}
            onInputPortMouseUp={onInputPortMouseUp}
            onClick={() => onNodeSelect(node.id)}
          />
        ))}

        {/* Empty state */}
        {isEmpty && (
          <div
            className="pointer-events-none flex flex-col items-center justify-center gap-4"
            style={{
              position: 'absolute', left: 0, top: 0,
              width: '100vw', height: 'calc(100vh - 14rem)',
              minWidth: 400,
            }}
          >
            <div className="flex flex-col items-center gap-4 opacity-70">
              <div className="w-16 h-16 rounded-2xl bg-white border-2 border-dashed border-slate-300 flex items-center justify-center shadow-sm">
                <MousePointerClick className="w-7 h-7 text-slate-400" />
              </div>
              <div className="text-center">
                <p style={{ fontSize: 15 }} className="font-semibold text-slate-600 mb-1">Start Building</p>
                <p style={{ fontSize: 12 }} className="text-slate-400 max-w-[240px] leading-relaxed">
                  Drag nodes from the left sidebar onto this canvas to create your workflow
                </p>
              </div>
              {/* Category hints */}
              <div className="flex flex-wrap gap-1.5 justify-center max-w-xs">
                {[
                  { label: 'Control', color: '#f97316', bg: '#fff7ed', border: '#f9731630' },
                  { label: 'Data', color: '#0ea5e9', bg: '#f0f9ff', border: '#0ea5e930' },
                  { label: 'Text', color: '#10b981', bg: '#ecfdf5', border: '#10b98130' },
                  { label: 'Integration', color: '#3b82f6', bg: '#eff6ff', border: '#3b82f630' },
                  { label: 'Output', color: '#6366f1', bg: '#eef2ff', border: '#6366f130' },
                ].map(c => (
                  <span
                    key={c.label}
                    style={{ fontSize: 10, backgroundColor: c.bg, color: c.color, borderColor: c.border }}
                    className="px-2 py-1 rounded-full font-semibold border"
                  >
                    {c.label}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 shadow-sm">
                  <Zap className="w-3 h-3 text-indigo-400" />
                  <span style={{ fontSize: 11 }} className="text-slate-500">Double-click a connection to delete it</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}