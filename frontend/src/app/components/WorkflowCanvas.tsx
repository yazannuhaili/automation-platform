import { MousePointerClick, Zap } from 'lucide-react';
import type { RefObject, DragEvent, MouseEvent as RMouseEvent, TouchEvent as RTouchEvent } from 'react';
import type { WorkflowNode, Connection, ConnectingState } from '../types';
import { NodeCard } from './NodeCard';
import { NODE_DEFINITIONS, NODE_WIDTH, getInputPortY, getOutputPortY, CANVAS_W, CANVAS_H } from '../constants';
import { useTheme } from '../context/ThemeContext';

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
  onCanvasTouchMove?: (e: RTouchEvent<HTMLDivElement>) => void;
  onCanvasTouchEnd?: () => void;
  onNodeMouseDown: (e: RMouseEvent<HTMLDivElement>, nodeId: string) => void;
  onNodeTouchStart?: (e: RTouchEvent<HTMLDivElement>, nodeId: string) => void;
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
  onCanvasTouchMove, onCanvasTouchEnd,
  onNodeMouseDown, onNodeTouchStart, onOutputPortMouseDown, onInputPortMouseUp, onNodeSelect, onDeleteConnection,
}: WorkflowCanvasProps) {
  const isEmpty = nodes.length === 0;
  const { isDark } = useTheme();

  const canvasBg   = isDark ? '#181715' : '#faf9f5';
  const dotColor   = isDark ? '#252320' : '#e6dfd8';
  const lineColor  = isDark ? '#2e2b27' : '#d0c9be';
  const lineHover  = isDark ? '#3b6fd4' : '#3b6fd4';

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
      className="flex-1 relative overflow-auto transition-colors duration-200"
      style={{
        cursor: connectingState ? 'crosshair' : 'default',
        background: canvasBg,
      }}
      onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }}
      onDrop={onCanvasDrop}
      onMouseMove={onCanvasMouseMove}
      onMouseUp={onCanvasMouseUp}
      onTouchMove={onCanvasTouchMove}
      onTouchEnd={onCanvasTouchEnd}
      onClick={onCanvasClick}
    >
      {/* Canvas inner (large scrollable area) */}
      <div style={{ position: 'relative', width: CANVAS_W, height: CANVAS_H }}>
        {/* Dot grid */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle, ${dotColor} 1.5px, transparent 1.5px)`,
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
              <polygon points="0 0, 7 2.5, 0 5" fill={lineColor} />
            </marker>
            <marker id="arrow-hover" markerWidth="7" markerHeight="5" refX="7" refY="2.5" orient="auto">
              <polygon points="0 0, 7 2.5, 0 5" fill={lineHover} />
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
                  stroke={lineColor} strokeWidth={2} strokeLinecap="round"
                  markerEnd="url(#arrow-normal)"
                  className="group-hover:stroke-[#3b6fd4] transition-colors duration-150"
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
              fill="none" stroke="#3b6fd4" strokeWidth={2}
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
            onTouchStart={onNodeTouchStart ? (e => onNodeTouchStart(e, node.id)) : undefined}
            onOutputPortMouseDown={onOutputPortMouseDown}
            onInputPortMouseUp={onInputPortMouseUp}
            onClick={() => onNodeSelect(node.id)}
          />
        ))}

        {/* Empty state */}
        {isEmpty && (
          <div
            className="pointer-events-none flex flex-col items-center justify-center"
            style={{
              position: 'absolute', left: 0, top: 0,
              width: '100vw', height: 'calc(100vh - 10rem)',
              minWidth: 300,
            }}
          >
            <div className="flex flex-col items-center gap-5 max-w-sm mx-auto px-6">
              {/* Central icon */}
              <div className="relative">
                <div className="w-20 h-20 rounded-3xl bg-[#efe9de] dark:bg-[#252320] border-2 border-dashed border-[#c8bfb2] dark:border-white/[0.1] flex items-center justify-center">
                  <MousePointerClick className="w-9 h-9 text-[#c8bfb2] dark:text-[#6c6a64]" />
                </div>
                {/* Decorative mini-nodes */}
                <div className="absolute -top-3 -right-3 w-8 h-8 rounded-xl bg-[#eef3fd] border border-[#3b6fd430] flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5 text-[#3b6fd4]" />
                </div>
                <div className="absolute -bottom-2 -left-3 w-7 h-7 rounded-xl bg-[#ecfdf5] border border-[#5db87230] flex items-center justify-center">
                  <span style={{ fontSize: 10 }} className="text-[#5db872] font-bold">→</span>
                </div>
              </div>

              {/* Headline */}
              <div className="text-center">
                <p
                  style={{ fontSize: 18, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.02em', fontWeight: 400 }}
                  className="text-[#3d3d3a] dark:text-[#a09d96] mb-2"
                >
                  Start building your workflow
                </p>
                <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#a09d96] dark:text-[#6c6a64] leading-relaxed hidden md:block">
                  Drag nodes from the <strong className="text-[#6c6a64] dark:text-[#8e8b82]">left sidebar</strong> onto this canvas, then connect them to create automations
                </p>
                <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#a09d96] dark:text-[#6c6a64] leading-relaxed md:hidden">
                  Tap <strong className="text-[#6c6a64] dark:text-[#8e8b82]">Nodes</strong> below to add nodes to your workflow
                </p>
              </div>

              {/* Category chips */}
              <div className="flex flex-wrap gap-1.5 justify-center">
                {[
                  { label: 'Trigger',     color: '#3b6fd4', bg: '#eef3fd',  border: '#3b6fd430' },
                  { label: 'Control',     color: '#e8a55a', bg: '#fdf5e6',  border: '#e8a55a30' },
                  { label: 'Data',        color: '#5db8a6', bg: '#edf8f6',  border: '#5db8a630' },
                  { label: 'Output',      color: '#6366f1', bg: '#eef2ff',  border: '#6366f130' },
                  { label: 'Text',        color: '#5db872', bg: '#ecfdf5',  border: '#5db87230' },
                  { label: 'Integration', color: '#8e8b82', bg: '#f5f0e8',  border: '#8e8b8230' },
                ].map(c => (
                  <span
                    key={c.label}
                    style={{ fontSize: 10, backgroundColor: c.bg, color: c.color, borderColor: c.border, fontFamily: 'Inter, sans-serif' }}
                    className="px-2.5 py-1 rounded-full font-semibold border"
                  >
                    {c.label}
                  </span>
                ))}
              </div>

              {/* Tips row */}
              <div className="flex flex-col gap-1.5 w-full">
                {[
                  { icon: '⚡', text: 'Add a Trigger node to define when this workflow runs' },
                  { icon: '🔗', text: 'Drag from output → input ports to connect nodes' },
                  { icon: '✕', text: 'Double-click any connection to remove it' },
                ].map((tip, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#faf9f5] dark:bg-[#252320] border border-[#e6dfd8] dark:border-white/[0.06]"
                  >
                    <span className="text-sm shrink-0">{tip.icon}</span>
                    <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#6c6a64]">
                      {tip.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}