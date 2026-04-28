import { useState, useRef, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { NodeSidebar } from './components/NodeSidebar';
import { WorkflowCanvas } from './components/WorkflowCanvas';
import { PropertiesPanel } from './components/PropertiesPanel';
import { OutputPanel } from './components/OutputPanel';
import { SaveModal } from './components/SaveModal';
import { LoadModal } from './components/LoadModal';
import { AIAssistant } from './components/AIAssistant';
import { TriggerModal } from './components/TriggerModal';
import { ActivationModal } from './components/ActivationModal';
import { AgentStatusBar } from './components/AgentStatusBar';
import { ThemeProvider } from './context/ThemeContext';
import { useAgentRunner } from './hooks/useAgentRunner';
import { Layers, Terminal, Sparkles } from 'lucide-react';
import type {
  WorkflowNode, Connection, LogEntry, DraggingState,
  ConnectingState, ExecutionStatus, NodeConfig, SavedWorkflow, NodeType,
  TriggerType, WorkflowStatus,
} from './types';
import { NODE_DEFINITIONS, NODE_WIDTH } from './constants';
import type { AIGeneratedWorkflow, AIAgentConfig } from './components/AIAssistant';
import type { TriggerConfig } from './components/TriggerModal';

// ─── helpers ───────────────────────────────────────────────────────────────
let _seq = 1;
const uid = (prefix: string) => `${prefix}_${Date.now()}_${_seq++}`;
const delay = (ms: number) => new Promise<void>(res => setTimeout(res, ms));

// Default configs for each node type when first dropped
const DEFAULT_CONFIGS: Record<NodeType, NodeConfig> = {
  log:            { text: 'Hello, World!' },
  color:          { text: 'Colored message', color: '#6366f1' },
  wait:           { duration: 2, timeUnit: 's' },
  'set-variable': { varName: 'myVar', varValue: 'Hello' },
  'get-variable': { varName: 'myVar' },
  condition:      { leftValue: '', operator: '==', rightValue: '' },
  transform:      { operation: 'uppercase' },
  'api-request':  { method: 'GET', url: 'https://jsonplaceholder.typicode.com/posts/1' },
  math:           { mathOperation: 'add', operand: 10 },
  merge:          { separator: ' · ' },
  debug:          { label: 'Debug Output' },
  alert:          { message: 'Something happened!', alertType: 'info' },
  trigger:        { triggerType: 'manual', payload: '' },
};

function topologicalSort(nodes: WorkflowNode[], connections: Connection[]): string[] {
  const inDeg: Record<string, number> = {};
  const adj: Record<string, string[]> = {};
  nodes.forEach(n => { inDeg[n.id] = 0; adj[n.id] = []; });
  connections.forEach(c => {
    if (adj[c.fromNodeId]) {
      adj[c.fromNodeId].push(c.toNodeId);
      inDeg[c.toNodeId] = (inDeg[c.toNodeId] ?? 0) + 1;
    }
  });
  const queue = nodes.filter(n => inDeg[n.id] === 0).map(n => n.id);
  const order: string[] = [];
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    adj[id].forEach(next => { if (--inDeg[next] === 0) queue.push(next); });
  }
  return order.length === nodes.length ? order : nodes.map(n => n.id);
}

// ─── AI layout helper ──────────────────────────────────────────────────────
const VALID_NODE_TYPES = new Set<string>([
  'log','color','wait','set-variable','get-variable','condition',
  'transform','api-request','math','merge','debug','alert','trigger',
]);

function computeAILayout(
  aiNodes: AIGeneratedWorkflow['nodes'],
  aiConnections: AIGeneratedWorkflow['connections'],
): Record<string, { x: number; y: number }> {
  const adj: Record<string, string[]> = {};
  const inDeg: Record<string, number> = {};
  aiNodes.forEach(n => { adj[n.id] = []; inDeg[n.id] = 0; });
  aiConnections.forEach(c => {
    if (adj[c.fromNodeId]) {
      adj[c.fromNodeId].push(c.toNodeId);
      inDeg[c.toNodeId] = (inDeg[c.toNodeId] ?? 0) + 1;
    }
  });
  const levels: Record<string, number> = {};
  const roots = aiNodes.filter(n => inDeg[n.id] === 0).map(n => n.id);
  const queue: { id: string; level: number }[] = roots.map(id => ({ id, level: 0 }));
  if (!queue.length && aiNodes.length > 0) queue.push({ id: aiNodes[0].id, level: 0 });
  while (queue.length) {
    const { id, level } = queue.shift()!;
    if (levels[id] === undefined || level > levels[id]) levels[id] = level;
    (adj[id] || []).forEach(next => queue.push({ id: next, level: level + 1 }));
  }
  aiNodes.forEach(n => { if (levels[n.id] === undefined) levels[n.id] = 0; });
  const byLevel: Record<number, string[]> = {};
  aiNodes.forEach(n => {
    const lv = levels[n.id] ?? 0;
    if (!byLevel[lv]) byLevel[lv] = [];
    byLevel[lv].push(n.id);
  });
  const NODE_W = 240, NODE_H = 140, H_GAP = 80, V_GAP = 50, START_X = 140, CENTER_Y = 320;
  const positions: Record<string, { x: number; y: number }> = {};
  Object.entries(byLevel).forEach(([lv, ids]) => {
    const level = parseInt(lv);
    const x = START_X + level * (NODE_W + H_GAP);
    const totalH = ids.length * NODE_H + (ids.length - 1) * V_GAP;
    const startY = CENTER_Y - totalH / 2;
    ids.forEach((id, i) => { positions[id] = { x, y: startY + i * (NODE_H + V_GAP) }; });
  });
  return positions;
}

// ─── component ────────────────────────────────────────────────────────────
export default function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  );
}

// ─── Mobile bottom sheet ────────────────────────────────────────────────────
function MobileSheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[60] flex flex-col justify-end">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        className="relative flex flex-col bg-[#faf9f5] dark:bg-[#181715] rounded-t-2xl border-t border-[#e6dfd8] dark:border-white/[0.07] overflow-hidden"
        style={{ maxHeight: '82dvh' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-8 h-1 rounded-full bg-[#e6dfd8] dark:bg-white/10" />
        </div>
        {children}
      </div>
    </div>
  );
}

function AppInner() {
  const [nodes, setNodes]                     = useState<WorkflowNode[]>([]);
  const [connections, setConnections]         = useState<Connection[]>([]);
  const [selectedNodeId, setSelectedNodeId]   = useState<string | null>(null);
  const [logs, setLogs]                       = useState<LogEntry[]>([]);
  const [execStatus, setExecStatus]           = useState<ExecutionStatus>('idle');
  const [workflowName, setWorkflowName]       = useState('Untitled Workflow');
  const [showSave, setShowSave]               = useState(false);
  const [showLoad, setShowLoad]               = useState(false);
  const [showAI, setShowAI]                   = useState(false);
  const [dragging, setDragging]               = useState<DraggingState | null>(null);
  const [connecting, setConnecting]           = useState<ConnectingState | null>(null);
  const [outputHeight, setOutputHeight]       = useState(210);
  // Workflow automation state
  const [triggerType, setTriggerType]         = useState<TriggerType>('manual');
  const [workflowStatus, setWorkflowStatus]   = useState<WorkflowStatus>('draft');
  const [workflowDescription, setWorkflowDescription] = useState('');
  const [triggerConfig, setTriggerConfig]     = useState<TriggerConfig>({ scheduleInterval: 15, scheduleUnit: 'minutes', webhookPath: '/webhook/my-workflow', eventName: 'workflow.trigger' });
  const [showTriggerModal, setShowTriggerModal] = useState(false);
  const [showActivateModal, setShowActivateModal] = useState(false);
  // Mobile state
  const [showMobileNodes,  setShowMobileNodes]  = useState(false);
  const [showMobileOutput, setShowMobileOutput] = useState(false);
  const [isMobile, setIsMobile]               = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const nodesRef       = useRef(nodes);       nodesRef.current = nodes;
  const connectionsRef = useRef(connections); connectionsRef.current = connections;
  const draggingRef    = useRef(dragging);    draggingRef.current = dragging;
  const connectingRef  = useRef(connecting);  connectingRef.current = connecting;

  const canvasRef = useRef<HTMLDivElement>(null);

  // Output panel resize
  const resizingRef      = useRef(false);
  const resizeStartY     = useRef(0);
  const resizeStartH     = useRef(0);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!resizingRef.current) return;
      const delta = resizeStartY.current - e.clientY;
      setOutputHeight(h => Math.max(100, Math.min(480, resizeStartH.current + delta)));
    };
    const onUp = () => { resizingRef.current = false; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, []);

  // ── addLog ──
  const addLog = useCallback((entry: Omit<LogEntry, 'id' | 'timestamp'>) => {
    setLogs(prev => [...prev, { ...entry, id: uid('log'), timestamp: new Date() }]);
  }, []);

  // ── canvas coordinate helper ──
  const toCanvasPosXY = (clientX: number, clientY: number) => {
    const el = canvasRef.current;
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    return { x: clientX - r.left + el.scrollLeft, y: clientY - r.top + el.scrollTop };
  };
  const toCanvasPos = (e: React.MouseEvent | MouseEvent) => toCanvasPosXY(e.clientX, e.clientY);

  // ── drop from sidebar ──
  const handleCanvasDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('nodeType') as NodeType;
    if (!type) return;
    const def = NODE_DEFINITIONS.find(d => d.type === type);
    if (!def) return;
    const el = canvasRef.current!;
    const r = el.getBoundingClientRect();
    const x = Math.max(20, e.clientX - r.left + el.scrollLeft - NODE_WIDTH / 2);
    const y = Math.max(20, e.clientY - r.top + el.scrollTop - 22);
    const newNode: WorkflowNode = {
      id: uid('node'),
      type,
      position: { x, y },
      config: { ...(DEFAULT_CONFIGS[type] ?? {}) },
      status: 'idle',
    };
    setNodes(prev => [...prev, newNode]);
    setSelectedNodeId(newNode.id);
  }, []);

  // ── mobile tap-to-add node ──
  const handleTapAddNode = useCallback((type: string) => {
    const nodeType = type as NodeType;
    const el = canvasRef.current;
    const centerX = el ? Math.max(20, el.clientWidth / 2 - NODE_WIDTH / 2) : 60;
    const idx = nodesRef.current.length;
    const y = Math.max(20, 60 + idx * 180);
    const newNode: WorkflowNode = {
      id: uid('node'),
      type: nodeType,
      position: { x: centerX, y },
      config: { ...(DEFAULT_CONFIGS[nodeType] ?? {}) },
      status: 'idle',
    };
    setNodes(prev => [...prev, newNode]);
    setSelectedNodeId(newNode.id);
    setShowMobileNodes(false);
  }, []);

  // ── node drag on canvas ──
  const handleNodeMouseDown = useCallback((e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    const node = nodesRef.current.find(n => n.id === nodeId);
    if (!node) return;
    const pos = toCanvasPos(e);
    setDragging({ nodeId, offsetX: pos.x - node.position.x, offsetY: pos.y - node.position.y });
    setSelectedNodeId(nodeId);
  }, []);

  // ── node touch start (mobile drag) ──
  const handleNodeTouchStart = useCallback((e: React.TouchEvent, nodeId: string) => {
    e.stopPropagation();
    const touch = e.touches[0];
    if (!touch) return;
    const node = nodesRef.current.find(n => n.id === nodeId);
    if (!node) return;
    const pos = toCanvasPosXY(touch.clientX, touch.clientY);
    setDragging({ nodeId, offsetX: pos.x - node.position.x, offsetY: pos.y - node.position.y });
    setSelectedNodeId(nodeId);
  }, []);

  // ── output port drag start ──
  const handleOutputPortMouseDown = useCallback((
    e: React.MouseEvent, nodeId: string, port: string, fromX: number, fromY: number,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const pos = toCanvasPos(e);
    setConnecting({ fromNodeId: nodeId, fromPort: port, fromX, fromY, mouseX: pos.x, mouseY: pos.y });
  }, []);

  // ── input port mouse up ──
  const handleInputPortMouseUp = useCallback((e: React.MouseEvent, nodeId: string, port: string) => {
    e.stopPropagation();
    const c = connectingRef.current;
    if (!c || c.fromNodeId === nodeId) { setConnecting(null); return; }
    const exists = connectionsRef.current.some(
      x => x.fromNodeId === c.fromNodeId && x.fromPort === c.fromPort && x.toNodeId === nodeId && x.toPort === port
    );
    if (!exists) {
      setConnections(prev => [
        ...prev.filter(x => !(x.toNodeId === nodeId && x.toPort === port)),
        { id: uid('conn'), fromNodeId: c.fromNodeId, fromPort: c.fromPort, toNodeId: nodeId, toPort: port },
      ]);
    }
    setConnecting(null);
  }, []);

  // ── canvas mouse move ──
  const handleCanvasMouseMove = useCallback((e: React.MouseEvent) => {
    const pos = toCanvasPos(e);
    if (draggingRef.current) {
      const { nodeId, offsetX, offsetY } = draggingRef.current;
      setNodes(prev => prev.map(n =>
        n.id === nodeId
          ? { ...n, position: { x: Math.max(0, pos.x - offsetX), y: Math.max(0, pos.y - offsetY) } }
          : n
      ));
    }
    if (connectingRef.current) {
      setConnecting(prev => prev ? { ...prev, mouseX: pos.x, mouseY: pos.y } : null);
    }
  }, []);

  // ── canvas touch move (mobile drag) ──
  const handleCanvasTouchMove = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch || !draggingRef.current) return;
    const pos = toCanvasPosXY(touch.clientX, touch.clientY);
    const { nodeId, offsetX, offsetY } = draggingRef.current;
    setNodes(prev => prev.map(n =>
      n.id === nodeId
        ? { ...n, position: { x: Math.max(0, pos.x - offsetX), y: Math.max(0, pos.y - offsetY) } }
        : n
    ));
  }, []);

  const handleCanvasTouchEnd  = useCallback(() => { setDragging(null); }, []);
  const handleCanvasMouseUp   = useCallback(() => { setDragging(null); setConnecting(null); }, []);
  const handleCanvasClick     = useCallback(() => { setSelectedNodeId(null); }, []);

  const handleDeleteNode = useCallback((nodeId: string) => {
    setNodes(prev => prev.filter(n => n.id !== nodeId));
    setConnections(prev => prev.filter(c => c.fromNodeId !== nodeId && c.toNodeId !== nodeId));
    setSelectedNodeId(null);
  }, []);

  const handleDeleteConnection = useCallback((connId: string) => {
    setConnections(prev => prev.filter(c => c.id !== connId));
  }, []);

  const handleConfigUpdate = useCallback((nodeId: string, config: Partial<NodeConfig>) => {
    setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, config: { ...n.config, ...config } } : n));
  }, []);

  const handleClear = useCallback(() => {
    setNodes([]);
    setConnections([]);
    setSelectedNodeId(null);
    setLogs([]);
    setExecStatus('idle');
  }, []);

  // ── run workflow ──
  const handleRun = useCallback(async () => {
    if (nodesRef.current.length === 0) {
      addLog({ level: 'error', message: 'No nodes in the workflow. Drag some nodes onto the canvas first.' });
      return;
    }
    setExecStatus('running');
    setLogs([]);
    setNodes(prev => prev.map(n => ({ ...n, status: 'pending' })));
    addLog({ level: 'system', message: '▶&nbsp; Workflow execution started' });
    await delay(200);

    const order = topologicalSort(nodesRef.current, connectionsRef.current);
    let hadError = false;

    // Execution context
    const variables: Record<string, string> = {};
    const nodeOutputs: Record<string, string> = {};

    const getInputValue = (nodeId: string, port: string): string => {
      const conn = connectionsRef.current.find(c => c.toNodeId === nodeId && c.toPort === port);
      if (!conn) return '';
      return nodeOutputs[`${conn.fromNodeId}:${conn.fromPort}`] ?? '';
    };

    for (const nodeId of order) {
      const node = nodesRef.current.find(n => n.id === nodeId);
      if (!node) continue;
      const def = NODE_DEFINITIONS.find(d => d.type === node.type);
      const name = def?.label ?? node.type;

      setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, status: 'running' } : n));
      await delay(400 + Math.random() * 400);

      try {
        let msg = '';
        let logLevel: 'success' | 'info' | 'warning' | 'error' | 'system' = 'success';

        switch (node.type) {
          // ── Output nodes ──────────────────────────────────────────────
          case 'log': {
            const text = (node.config.text || getInputValue(nodeId, 'text') || '').trim() || '(empty)';
            msg = text;
            nodeOutputs[`${nodeId}:output`] = text;
            break;
          }

          case 'color': {
            const text = (node.config.text || getInputValue(nodeId, 'text') || '').trim() || '(empty)';
            const color = node.config.color || '#6366f1';
            msg = `<span style="color:${color};font-weight:600">${text}</span>`;
            nodeOutputs[`${nodeId}:output`] = text;
            break;
          }

          case 'debug': {
            const input = getInputValue(nodeId, 'input');
            const label = node.config.label || 'Debug';
            nodeOutputs[`${nodeId}:output`] = input;
            msg = `<span style="color:#64748b;font-weight:600">[${label}]</span> ${
              input ? `"${input}"` : '<span style="color:#94a3b8">(no input connected)</span>'
            }`;
            logLevel = 'info';
            break;
          }

          case 'alert': {
            const message = node.config.message || getInputValue(nodeId, 'input') || '';
            const type = node.config.alertType || 'info';
            const colors: Record<string, string> = {
              info: '#3b82f6', success: '#22c55e', warning: '#f59e0b', error: '#ef4444',
            };
            nodeOutputs[`${nodeId}:output`] = message;
            msg = `🔔 <span style="color:${colors[type]};font-weight:600">[${type.toUpperCase()}]</span> ${message || '(empty message)'}`;
            logLevel = type === 'error' ? 'error' : type === 'warning' ? 'warning' : type === 'success' ? 'success' : 'info';
            break;
          }

          // ── Control nodes ─────────────────────────────────────────────
          case 'wait': {
            const dur = node.config.duration ?? 1;
            const unit = node.config.timeUnit ?? 's';
            const ms = unit === 'ms' ? dur : unit === 's' ? dur * 1000 : unit === 'm' ? dur * 60000 : dur * 3600000;
            await delay(Math.min(ms, 2500));
            const passthrough = getInputValue(nodeId, 'input');
            nodeOutputs[`${nodeId}:output`] = passthrough;
            msg = `⏱ Waited <strong>${dur}${unit}</strong> — execution resumed`;
            logLevel = 'info';
            break;
          }

          case 'condition': {
            const left = node.config.leftValue || getInputValue(nodeId, 'input') || '';
            const op = node.config.operator || '==';
            const right = node.config.rightValue || '';
            let result = false;
            switch (op) {
              case '==':         result = String(left) === String(right); break;
              case '!=':         result = String(left) !== String(right); break;
              case '>':          result = parseFloat(left) > parseFloat(right); break;
              case '<':          result = parseFloat(left) < parseFloat(right); break;
              case '>=':         result = parseFloat(left) >= parseFloat(right); break;
              case '<=':         result = parseFloat(left) <= parseFloat(right); break;
              case 'contains':   result = String(left).includes(String(right)); break;
              case 'starts-with': result = String(left).startsWith(String(right)); break;
              case 'ends-with':  result = String(left).endsWith(String(right)); break;
            }
            const val = getInputValue(nodeId, 'input') || left;
            nodeOutputs[`${nodeId}:true`]  = result ? val : '';
            nodeOutputs[`${nodeId}:false`] = result ? '' : val;
            const rc = result ? '#22c55e' : '#ef4444';
            msg = `🔀 <strong>${left || '(input)'} ${op} ${right || '""'}</strong> → <span style="color:${rc};font-weight:700">${result ? 'TRUE' : 'FALSE'}</span>`;
            logLevel = 'info';
            break;
          }

          // ── Data nodes ────────────────────────────────────────────────
          case 'set-variable': {
            const varName = (node.config.varName || 'variable').trim();
            const connected = getInputValue(nodeId, 'value');
            const varValue = connected || node.config.varValue || '';
            variables[varName] = varValue;
            nodeOutputs[`${nodeId}:output`] = varValue;
            msg = `💾 Set <span style="color:#0ea5e9;font-weight:600">${varName}</span> = <span style="color:#64748b">"${varValue}"</span>`;
            logLevel = 'info';
            break;
          }

          case 'get-variable': {
            const varName = (node.config.varName || 'variable').trim();
            const value = variables[varName] ?? undefined;
            nodeOutputs[`${nodeId}:output`] = value ?? '';
            if (value === undefined) {
              msg = `📖 Get <span style="color:#06b6d4;font-weight:600">${varName}</span> → <span style="color:#ef4444">(not set)</span>`;
              logLevel = 'warning';
            } else {
              msg = `📖 Get <span style="color:#06b6d4;font-weight:600">${varName}</span> → <span style="color:#64748b">"${value}"</span>`;
              logLevel = 'info';
            }
            break;
          }

          case 'math': {
            const inputStr = getInputValue(nodeId, 'input');
            const input = parseFloat(inputStr || '0') || 0;
            const op = node.config.mathOperation || 'add';
            const operand = node.config.operand ?? 0;
            const symbols: Record<string, string> = {
              add: '+', subtract: '−', multiply: '×', divide: '÷',
              modulo: '%', power: '^', round: '≈', abs: '|x|', ceil: '⌈⌉', floor: '⌊⌋',
            };
            let result: number;
            switch (op) {
              case 'add':      result = input + operand; break;
              case 'subtract': result = input - operand; break;
              case 'multiply': result = input * operand; break;
              case 'divide':
                if (operand === 0) throw new Error('Division by zero');
                result = input / operand;
                break;
              case 'modulo':   result = input % operand; break;
              case 'power':    result = Math.pow(input, operand); break;
              case 'round':    result = Math.round(input); break;
              case 'abs':      result = Math.abs(input); break;
              case 'ceil':     result = Math.ceil(input); break;
              case 'floor':    result = Math.floor(input); break;
              default:         result = input;
            }
            nodeOutputs[`${nodeId}:output`] = String(result);
            const sym = symbols[op] || op;
            const opPart = ['round', 'abs', 'ceil', 'floor'].includes(op) ? '' : ` ${sym} ${operand}`;
            msg = `🔢 Math: ${input}${opPart} = <strong>${Number.isInteger(result) ? result : result.toFixed(4)}</strong>`;
            logLevel = 'info';
            break;
          }

          case 'merge': {
            const a = getInputValue(nodeId, 'input1');
            const b = getInputValue(nodeId, 'input2');
            const sep = node.config.separator ?? ', ';
            const parts = [a, b].filter(Boolean);
            const result = parts.join(sep);
            nodeOutputs[`${nodeId}:output`] = result;
            msg = `🔗 Merge: <span style="color:#a855f7">"${a || '(empty)'}"</span> + <span style="color:#a855f7">"${b || '(empty)'}"</span> → <strong>"${result}"</strong>`;
            logLevel = 'info';
            break;
          }

          // ── Text nodes ───────────────────────────────────────────────
          case 'transform': {
            const text = getInputValue(nodeId, 'text') || node.config.text || 'Hello World';
            const op = node.config.operation || 'uppercase';
            let result = text;
            switch (op) {
              case 'uppercase': result = text.toUpperCase(); break;
              case 'lowercase': result = text.toLowerCase(); break;
              case 'trim':      result = text.trim(); break;
              case 'reverse':   result = text.split('').reverse().join(''); break;
              case 'replace':   result = text.replaceAll(node.config.searchValue || '', node.config.replaceValue || ''); break;
              case 'append':    result = text + (node.config.appendValue || ''); break;
              case 'prepend':   result = (node.config.prependValue || '') + text; break;
            }
            nodeOutputs[`${nodeId}:output`] = result;
            msg = `✨ Transform [<span style="color:#10b981;font-weight:600">${op}</span>]: <strong>"${result}"</strong>`;
            logLevel = 'success';
            break;
          }

          // ── Integration nodes ─────────────────────────────────────────
          case 'api-request': {
            const method = node.config.method || 'GET';
            const url = node.config.url || '';
            // Simulate API call with mock response
            await delay(600 + Math.random() * 400);
            const mockResponses: Record<string, object> = {
              GET:    { status: 200, data: { id: 1, title: 'Mock Response', userId: 1 } },
              POST:   { status: 201, data: { id: 101, created: true } },
              PUT:    { status: 200, data: { updated: true } },
              PATCH:  { status: 200, data: { patched: true } },
              DELETE: { status: 204, data: null },
            };
            const resp = mockResponses[method] || mockResponses.GET;
            const respJson = JSON.stringify((resp as any).data);
            nodeOutputs[`${nodeId}:response`] = respJson;
            nodeOutputs[`${nodeId}:error`] = '';
            const statusCode = (resp as any).status;
            const statusColor = statusCode < 300 ? '#22c55e' : '#ef4444';
            const host = url.replace(/^https?:\/\//, '').split('/')[0] || 'example.com';
            msg = `🌐 <span style="color:#3b82f6;font-weight:600">${method}</span> ${host} → <span style="color:${statusColor};font-weight:600">${statusCode}</span> — ${respJson}`;
            logLevel = 'success';
            break;
          }

          // ── Trigger node ──────────────────────────────────────────────
          case 'trigger': {
            const triggerTypeVal = node.config.triggerType || 'manual';
            const payload = node.config.payload || '';
            nodeOutputs[`${nodeId}:output`] = payload;
            const triggerColors: Record<string, string> = {
              manual: '#6c6a64', scheduled: '#5db8a6', webhook: '#3b6fd4', event: '#e8a55a',
            };
            const tc = triggerColors[triggerTypeVal] || '#6c6a64';
            msg = `⚡ Trigger [<span style="color:${tc};font-weight:600">${triggerTypeVal.toUpperCase()}</span>]${payload ? ` → <span style="color:#64748b">"${payload}"</span>` : ' — workflow started'}`;
            logLevel = 'system';
            break;
          }

          default: {
            msg = `Node type "${node.type}" executed`;
            break;
          }
        }

        addLog({ level: logLevel, message: msg, nodeId, nodeName: name });
        setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, status: 'success' } : n));
      } catch (err: any) {
        addLog({ level: 'error', message: err?.message ?? 'Node failed', nodeId, nodeName: name });
        setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, status: 'error' } : n));
        hadError = true;
        break;
      }
      await delay(120);
    }

    if (hadError) {
      setExecStatus('error');
      addLog({ level: 'error', message: '✗&nbsp; Workflow finished with errors.' });
    } else {
      setExecStatus('success');
      addLog({ level: 'system', message: `✓&nbsp; Workflow completed — ${order.length} node${order.length !== 1 ? 's' : ''} executed successfully.` });
      await delay(4000);
      setExecStatus('idle');
    }
  }, [addLog]);

  // ── apply AI workflow ──
  const handleApplyAIWorkflow = useCallback((aiWorkflow: AIGeneratedWorkflow) => {
    const validNodes = aiWorkflow.nodes.filter(n => VALID_NODE_TYPES.has(n.type));
    const positions = computeAILayout(validNodes, aiWorkflow.connections);

    // Map old AI IDs → new UIDs
    const idMap: Record<string, string> = {};
    validNodes.forEach(n => { idMap[n.id] = uid('node'); });

    const newNodes: WorkflowNode[] = validNodes.map(n => ({
      id: idMap[n.id],
      type: n.type as NodeType,
      position: positions[n.id] ?? { x: 140, y: 300 },
      config: { ...(DEFAULT_CONFIGS[n.type as NodeType] ?? {}), ...(n.config as NodeConfig) },
      status: 'idle' as ExecutionStatus,
    }));

    const newConnections: Connection[] = aiWorkflow.connections
      .filter(c => idMap[c.fromNodeId] && idMap[c.toNodeId])
      .map(c => ({
        id: uid('conn'),
        fromNodeId: idMap[c.fromNodeId],
        fromPort: c.fromPort,
        toNodeId: idMap[c.toNodeId],
        toPort: c.toPort,
      }));

    setNodes(newNodes);
    setConnections(newConnections);
    setSelectedNodeId(null);
    setExecStatus('idle');
    setWorkflowName(aiWorkflow.name || 'AI Generated Workflow');
    addLog({
      level: 'system',
      message: `✨&nbsp; AI generated workflow <strong>"${aiWorkflow.name}"</strong> applied — ${newNodes.length} nodes, ${newConnections.length} connections.`,
    });
  }, [addLog]);

  // ── deploy as agent (apply + activate with suggested trigger) ──
  const handleDeployAgent = useCallback((aiWorkflow: AIGeneratedWorkflow, agentConfig: AIAgentConfig) => {
    handleApplyAIWorkflow(aiWorkflow);
    // Apply trigger config from AI suggestion
    setTriggerType(agentConfig.triggerType);
    setTriggerConfig(prev => ({
      ...prev,
      scheduleInterval: agentConfig.scheduleInterval ?? prev.scheduleInterval,
      scheduleUnit: agentConfig.scheduleUnit ?? prev.scheduleUnit,
      eventName: agentConfig.eventName ?? prev.eventName,
    }));
    setWorkflowStatus('active');
    const label =
      agentConfig.triggerType === 'scheduled'
        ? `every ${agentConfig.scheduleInterval ?? 1} ${agentConfig.scheduleUnit ?? 'minutes'}`
        : agentConfig.triggerType === 'event'
        ? `on event "${agentConfig.eventName ?? 'workflow.trigger'}"`
        : agentConfig.triggerType;
    addLog({
      level: 'system',
      message: `🚀&nbsp; Agent deployed &amp; activated — <strong>${label}</strong>`,
    });
  }, [handleApplyAIWorkflow, addLog]);

  // ── agent runner hook ──
  const agentRunner = useAgentRunner({
    workflowStatus,
    triggerType,
    triggerConfig,
    nodeCount: nodes.length,
    onRun: handleRun,
    onLog: (msg) => addLog({ level: 'system', message: msg }),
  });

  // ── save ──
  const handleSave = useCallback((name: string) => {
    const wf: SavedWorkflow = {
      id: uid('wf'),
      name,
      nodes: nodesRef.current,
      connections: connectionsRef.current,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const saved: SavedWorkflow[] = JSON.parse(localStorage.getItem('workflows') || '[]');
    saved.push(wf);
    localStorage.setItem('workflows', JSON.stringify(saved));
    setWorkflowName(name);
    setShowSave(false);
    addLog({ level: 'system', message: `💾&nbsp; Workflow <strong>"${name}"</strong> saved successfully.` });
  }, [addLog]);

  // ── load ──
  const handleLoad = useCallback((wf: SavedWorkflow) => {
    setNodes(wf.nodes.map(n => ({ ...n, status: 'idle' })));
    setConnections(wf.connections);
    setWorkflowName(wf.name);
    setSelectedNodeId(null);
    setExecStatus('idle');
    setShowLoad(false);
    addLog({ level: 'system', message: `📂&nbsp; Workflow <strong>"${wf.name}"</strong> loaded.` });
  }, [addLog]);

  const selectedNode = nodes.find(n => n.id === selectedNodeId) ?? null;
  const nodeConnectionCount = selectedNodeId
    ? connections.filter(c => c.fromNodeId === selectedNodeId || c.toNodeId === selectedNodeId).length
    : 0;

  const canvasProps = {
    canvasRef,
    nodes,
    connections,
    selectedNodeId,
    connectingState: connecting,
    draggingNodeId: dragging?.nodeId ?? null,
    onCanvasDrop: handleCanvasDrop,
    onCanvasMouseMove: handleCanvasMouseMove,
    onCanvasMouseUp: handleCanvasMouseUp,
    onCanvasClick: handleCanvasClick,
    onCanvasTouchMove: handleCanvasTouchMove,
    onCanvasTouchEnd: handleCanvasTouchEnd,
    onNodeMouseDown: handleNodeMouseDown,
    onNodeTouchStart: handleNodeTouchStart,
    onOutputPortMouseDown: handleOutputPortMouseDown,
    onInputPortMouseUp: handleInputPortMouseUp,
    onNodeSelect: setSelectedNodeId,
    onDeleteConnection: handleDeleteConnection,
  };

  return (
    <div className="flex flex-col h-[100dvh] w-screen overflow-hidden bg-[#faf9f5] dark:bg-[#181715] transition-colors duration-200">
      <Header
        workflowName={workflowName}
        onWorkflowNameChange={setWorkflowName}
        executionStatus={execStatus}
        triggerType={triggerType}
        workflowStatus={workflowStatus}
        onSave={() => setShowSave(true)}
        onLoad={() => setShowLoad(true)}
        onRun={handleRun}
        onClear={handleClear}
        isRunning={execStatus === 'running'}
        onToggleAI={() => setShowAI(v => !v)}
        isAIOpen={showAI}
        onActivate={() => setShowActivateModal(true)}
        onOpenTrigger={() => setShowTriggerModal(true)}
      />

      <div className="flex flex-1 min-h-0 relative overflow-hidden">
        {/* Desktop NodeSidebar */}
        <div className="hidden md:flex">
          <NodeSidebar onBuildWithAI={() => setShowAI(true)} />
        </div>

        <div className="flex flex-col flex-1 min-w-0 min-h-0">
          <WorkflowCanvas {...canvasProps} />

          {/* Agent status bar — shows between canvas & output when workflow is active/paused */}
          {workflowStatus !== 'draft' && (
            <AgentStatusBar
              workflowName={workflowName}
              workflowStatus={workflowStatus}
              triggerType={triggerType}
              scheduleLabel={`every ${triggerConfig.scheduleInterval ?? 1} ${triggerConfig.scheduleUnit ?? 'minutes'}`}
              eventName={triggerConfig.eventName ?? 'workflow.trigger'}
              runner={agentRunner}
              onActivate={() => setShowActivateModal(true)}
              onRunNow={handleRun}
              onOpenTrigger={() => setShowTriggerModal(true)}
            />
          )}

          {/* Desktop OutputPanel */}
          <div className="hidden md:block">
            <OutputPanel
              logs={logs}
              height={outputHeight}
              onClear={() => setLogs([])}
              onResizeStart={e => {
                e.preventDefault();
                resizingRef.current = true;
                resizeStartY.current = e.clientY;
                resizeStartH.current = outputHeight;
              }}
            />
          </div>
        </div>

        {/* Desktop PropertiesPanel */}
        <div className="hidden md:flex">
          <PropertiesPanel
            selectedNode={selectedNode}
            onConfigUpdate={handleConfigUpdate}
            onDeleteNode={handleDeleteNode}
            connectionCount={nodeConnectionCount}
            triggerType={triggerType}
            workflowStatus={workflowStatus}
            workflowDescription={workflowDescription}
            nodeCount={nodes.length}
            totalConnectionCount={connections.length}
            onOpenTrigger={() => setShowTriggerModal(true)}
            onActivate={() => setShowActivateModal(true)}
            onWorkflowDescriptionChange={setWorkflowDescription}
          />
        </div>

        <AIAssistant
          isOpen={showAI}
          onClose={() => setShowAI(false)}
          onApplyWorkflow={handleApplyAIWorkflow}
          onDeployAgent={handleDeployAgent}
          hasExistingNodes={nodes.length > 0}
        />
      </div>

      {/* ── Mobile bottom navigation bar ── */}
      <div className="md:hidden flex items-center h-14 border-t border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#181715] shrink-0">
        {[
          { icon: Layers,   label: 'Nodes',  action: () => { setShowMobileOutput(false); setShowMobileNodes(v => !v); },  active: showMobileNodes },
          { icon: Terminal, label: 'Logs',   action: () => { setShowMobileNodes(false); setShowMobileOutput(v => !v); }, active: showMobileOutput },
          { icon: Sparkles, label: 'AI',     action: () => { setShowAI(v => !v); },                                      active: showAI },
        ].map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={item.action}
              className={`flex-1 flex flex-col items-center justify-center gap-1 h-full transition-colors ${
                item.active
                  ? 'text-[#3b6fd4]'
                  : 'text-[#a09d96] dark:text-[#6c6a64] hover:text-[#6c6a64] dark:hover:text-[#a09d96]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span style={{ fontSize: 10, fontFamily: 'Inter, sans-serif', fontWeight: 500 }}>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Mobile: Node Library sheet ── */}
      {isMobile && showMobileNodes && (
        <MobileSheet onClose={() => setShowMobileNodes(false)}>
          <NodeSidebar
            onTapAdd={handleTapAddNode}
            onClose={() => setShowMobileNodes(false)}
            onBuildWithAI={() => { setShowAI(true); setShowMobileNodes(false); }}
          />
        </MobileSheet>
      )}

      {/* ── Mobile: Output log sheet ── */}
      {isMobile && showMobileOutput && (
        <MobileSheet onClose={() => setShowMobileOutput(false)}>
          <OutputPanel
            logs={logs}
            height={420}
            onClear={() => setLogs([])}
            onResizeStart={() => {}}
          />
        </MobileSheet>
      )}

      {/* ── Mobile: Properties sheet (auto-opens when node selected) ── */}
      {isMobile && selectedNode && !showMobileNodes && !showMobileOutput && (
        <MobileSheet onClose={() => setSelectedNodeId(null)}>
          <PropertiesPanel
            selectedNode={selectedNode}
            onConfigUpdate={handleConfigUpdate}
            onDeleteNode={handleDeleteNode}
            connectionCount={nodeConnectionCount}
            onClose={() => setSelectedNodeId(null)}
            triggerType={triggerType}
            workflowStatus={workflowStatus}
            workflowDescription={workflowDescription}
            nodeCount={nodes.length}
            totalConnectionCount={connections.length}
            onOpenTrigger={() => setShowTriggerModal(true)}
            onActivate={() => setShowActivateModal(true)}
            onWorkflowDescriptionChange={setWorkflowDescription}
          />
        </MobileSheet>
      )}

      {showSave && (
        <SaveModal
          currentName={workflowName}
          nodeCount={nodes.length}
          connectionCount={connections.length}
          onSave={handleSave}
          onClose={() => setShowSave(false)}
        />
      )}

      {showLoad && (
        <LoadModal
          onLoad={handleLoad}
          onClose={() => setShowLoad(false)}
        />
      )}

      {/* ── Trigger configuration modal ── */}
      {showTriggerModal && (
        <TriggerModal
          currentTrigger={triggerType}
          currentConfig={triggerConfig}
          onSave={(type, config) => {
            setTriggerType(type);
            setTriggerConfig(config);
            setShowTriggerModal(false);
            addLog({ level: 'system', message: `⚡&nbsp; Trigger updated to <strong>${type}</strong> mode.` });
          }}
          onClose={() => setShowTriggerModal(false)}
        />
      )}

      {/* ── Activation modal ── */}
      {showActivateModal && (
        <ActivationModal
          workflowName={workflowName}
          triggerType={triggerType}
          workflowStatus={workflowStatus}
          nodeCount={nodes.length}
          connectionCount={connections.length}
          onConfirm={() => {
            const next: WorkflowStatus = workflowStatus === 'active' ? 'paused' : 'active';
            setWorkflowStatus(next);
            setShowActivateModal(false);
            addLog({
              level: 'system',
              message: next === 'active'
                ? `⚡&nbsp; Workflow <strong>activated</strong> — running in <strong>${triggerType}</strong> mode.`
                : `⏸&nbsp; Workflow <strong>paused</strong>.`,
            });
          }}
          onClose={() => setShowActivateModal(false)}
        />
      )}

    </div>
  );
}