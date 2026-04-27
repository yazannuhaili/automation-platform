import { useState, useRef, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { NodeSidebar } from './components/NodeSidebar';
import { WorkflowCanvas } from './components/WorkflowCanvas';
import { PropertiesPanel } from './components/PropertiesPanel';
import { OutputPanel } from './components/OutputPanel';
import { SaveModal } from './components/SaveModal';
import { LoadModal } from './components/LoadModal';
import { api, toSavedWorkflow } from '../api/client';
import type {
  WorkflowNode, Connection, LogEntry, DraggingState,
  ConnectingState, ExecutionStatus, NodeConfig, SavedWorkflow, NodeType,
} from './types';
import { NODE_DEFINITIONS, NODE_WIDTH } from './constants';

// ─── helpers ───────────────────────────────────────────────────────────────
let _seq = 1;
const uid = (prefix: string) => `${prefix}_${Date.now()}_${_seq++}`;
const delay = (ms: number) => new Promise<void>(res => setTimeout(res, ms));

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
};

// ─── component ─────────────────────────────────────────────────────────────
export default function App() {
  const [nodes, setNodes]                     = useState<WorkflowNode[]>([]);
  const [connections, setConnections]         = useState<Connection[]>([]);
  const [selectedNodeId, setSelectedNodeId]   = useState<string | null>(null);
  const [logs, setLogs]                       = useState<LogEntry[]>([]);
  const [execStatus, setExecStatus]           = useState<ExecutionStatus>('idle');
  const [workflowName, setWorkflowName]       = useState('Untitled Workflow');
  const [currentWorkflowId, setCurrentWorkflowId] = useState<string | null>(null);
  const [showSave, setShowSave]               = useState(false);
  const [showLoad, setShowLoad]               = useState(false);
  const [savedWorkflows, setSavedWorkflows]   = useState<SavedWorkflow[]>([]);
  const [dragging, setDragging]               = useState<DraggingState | null>(null);
  const [connecting, setConnecting]           = useState<ConnectingState | null>(null);
  const [outputHeight, setOutputHeight]       = useState(210);

  const nodesRef       = useRef(nodes);       nodesRef.current = nodes;
  const connectionsRef = useRef(connections); connectionsRef.current = connections;
  const draggingRef    = useRef(dragging);    draggingRef.current = dragging;
  const connectingRef  = useRef(connecting);  connectingRef.current = connecting;

  const canvasRef = useRef<HTMLDivElement>(null);
  const resizingRef  = useRef(false);
  const resizeStartY = useRef(0);
  const resizeStartH = useRef(0);

  // ── Bootstrap: load workflow list from backend ──
  useEffect(() => {
    api.listWorkflows()
      .then(list => setSavedWorkflows(list.map(toSavedWorkflow)))
      .catch(console.error);
  }, []);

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

  const addLog = useCallback((entry: Omit<LogEntry, 'id' | 'timestamp'>) => {
    setLogs(prev => [...prev, { ...entry, id: uid('log'), timestamp: new Date() }]);
  }, []);

  const toCanvasPos = (e: React.MouseEvent | MouseEvent) => {
    const el = canvasRef.current;
    if (!el) return { x: 0, y: 0 };
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left + el.scrollLeft, y: e.clientY - r.top + el.scrollTop };
  };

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

  const handleNodeMouseDown = useCallback((e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    const node = nodesRef.current.find(n => n.id === nodeId);
    if (!node) return;
    const pos = toCanvasPos(e);
    setDragging({ nodeId, offsetX: pos.x - node.position.x, offsetY: pos.y - node.position.y });
    setSelectedNodeId(nodeId);
  }, []);

  const handleOutputPortMouseDown = useCallback((
    e: React.MouseEvent, nodeId: string, port: string, fromX: number, fromY: number,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const pos = toCanvasPos(e);
    setConnecting({ fromNodeId: nodeId, fromPort: port, fromX, fromY, mouseX: pos.x, mouseY: pos.y });
  }, []);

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

  const handleCanvasMouseUp  = useCallback(() => { setDragging(null); setConnecting(null); }, []);
  const handleCanvasClick    = useCallback(() => { setSelectedNodeId(null); }, []);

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
    setCurrentWorkflowId(null);
    setWorkflowName('Untitled Workflow');
  }, []);

  // ── Save to backend ──────────────────────────────────────────────────────────
  const handleSave = useCallback(async (name: string) => {
    const payload = {
      name,
      nodes: nodesRef.current.map(n => ({ ...n, status: 'idle' as const })),
      connections: connectionsRef.current,
    };
    try {
      let saved;
      if (currentWorkflowId) {
        saved = await api.updateWorkflow(currentWorkflowId, payload);
      } else {
        saved = await api.createWorkflow(payload);
        setCurrentWorkflowId(saved.id);
      }
      setWorkflowName(name);
      setShowSave(false);
      addLog({ level: 'system', message: `💾&nbsp; Workflow <strong>"${name}"</strong> saved to server.` });
      api.listWorkflows().then(list => setSavedWorkflows(list.map(toSavedWorkflow))).catch(console.error);
    } catch (err: any) {
      addLog({ level: 'error', message: `Save failed: ${err.message}` });
    }
  }, [currentWorkflowId, addLog]);

  // ── Load from backend ────────────────────────────────────────────────────────
  const handleLoad = useCallback((wf: SavedWorkflow) => {
    setNodes(wf.nodes.map(n => ({ ...n, status: 'idle' as const })));
    setConnections(wf.connections);
    setWorkflowName(wf.name);
    setCurrentWorkflowId(wf.id);
    setSelectedNodeId(null);
    setExecStatus('idle');
    setShowLoad(false);
    addLog({ level: 'system', message: `📂&nbsp; Workflow <strong>"${wf.name}"</strong> loaded.` });
  }, [addLog]);

  // ── Delete from backend ──────────────────────────────────────────────────────
  const handleDeleteWorkflow = useCallback(async (id: string) => {
    try {
      await api.deleteWorkflow(id);
      setSavedWorkflows(prev => prev.filter(w => w.id !== id));
      if (id === currentWorkflowId) setCurrentWorkflowId(null);
    } catch (err: any) {
      addLog({ level: 'error', message: `Delete failed: ${err.message}` });
    }
  }, [currentWorkflowId, addLog]);

  const handleOpenLoad = useCallback(async () => {
    try {
      const list = await api.listWorkflows();
      setSavedWorkflows(list.map(toSavedWorkflow));
    } catch (err: any) {
      addLog({ level: 'error', message: `Could not fetch workflows: ${err.message}` });
    }
    setShowLoad(true);
  }, [addLog]);

  // ── Run: save → backend execute → animate node-by-node ───────────────────────
  const handleRun = useCallback(async () => {
    if (nodesRef.current.length === 0) {
      addLog({ level: 'error', message: 'No nodes in the workflow. Drag some nodes onto the canvas first.' });
      return;
    }

    setExecStatus('running');
    setLogs([]);
    setNodes(prev => prev.map(n => ({ ...n, status: 'pending' })));
    addLog({ level: 'system', message: '▶&nbsp; Saving and executing workflow on server…' });
    await delay(150);

    try {
      const payload = {
        name: workflowName,
        nodes: nodesRef.current.map(n => ({ ...n, status: 'idle' as const })),
        connections: connectionsRef.current,
      };

      let wfId = currentWorkflowId;
      if (wfId) {
        await api.updateWorkflow(wfId, payload);
      } else {
        const saved = await api.createWorkflow(payload);
        wfId = saved.id;
        setCurrentWorkflowId(wfId);
        api.listWorkflows().then(list => setSavedWorkflows(list.map(toSavedWorkflow))).catch(console.error);
      }

      // Execute on backend — returns executionOrder + per-node results
      const result = await api.runWorkflow(wfId);

      addLog({ level: 'system', message: '▶&nbsp; Workflow execution started' });
      await delay(200);

      let hadError = false;

      for (const nodeId of result.executionOrder) {
        const node = nodesRef.current.find(n => n.id === nodeId);
        if (!node) continue;
        const def = NODE_DEFINITIONS.find(d => d.type === node.type);
        const nodeName = def?.label ?? node.type;
        const nodeResult = result.nodeResults[nodeId];

        setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, status: 'running' } : n));
        await delay(400 + Math.random() * 300);

        if (!nodeResult) {
          setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, status: 'error' } : n));
          addLog({ level: 'error', message: `Node "${nodeName}" returned no result`, nodeId, nodeName });
          hadError = true;
          break;
        }

        const isErr = nodeResult.level === 'error';
        setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, status: isErr ? 'error' : 'success' } : n));
        addLog({ level: nodeResult.level, message: nodeResult.message, nodeId, nodeName });

        if (isErr) { hadError = true; break; }
        await delay(100);
      }

      if (hadError) {
        setExecStatus('error');
        addLog({ level: 'error', message: '✗&nbsp; Workflow finished with errors.' });
      } else {
        setExecStatus('success');
        const n = result.executionOrder.length;
        addLog({ level: 'system', message: `✓&nbsp; Workflow completed — ${n} node${n !== 1 ? 's' : ''} executed successfully.` });
        await delay(4000);
        setExecStatus('idle');
      }
    } catch (err: any) {
      setExecStatus('error');
      addLog({ level: 'error', message: `Execution failed: ${err.message}` });
      setNodes(prev => prev.map(n => ({ ...n, status: 'idle' })));
    }
  }, [workflowName, currentWorkflowId, addLog]);

  const selectedNode = nodes.find(n => n.id === selectedNodeId) ?? null;
  const nodeConnectionCount = selectedNodeId
    ? connections.filter(c => c.fromNodeId === selectedNodeId || c.toNodeId === selectedNodeId).length
    : 0;

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden" style={{ background: '#f8fafc' }}>
      <Header
        workflowName={workflowName}
        onWorkflowNameChange={setWorkflowName}
        executionStatus={execStatus}
        onSave={() => setShowSave(true)}
        onLoad={handleOpenLoad}
        onRun={handleRun}
        onClear={handleClear}
        isRunning={execStatus === 'running'}
      />

      <div className="flex flex-1 min-h-0">
        <NodeSidebar />

        <div className="flex flex-col flex-1 min-w-0 min-h-0">
          <WorkflowCanvas
            canvasRef={canvasRef}
            nodes={nodes}
            connections={connections}
            selectedNodeId={selectedNodeId}
            connectingState={connecting}
            draggingNodeId={dragging?.nodeId ?? null}
            onCanvasDrop={handleCanvasDrop}
            onCanvasMouseMove={handleCanvasMouseMove}
            onCanvasMouseUp={handleCanvasMouseUp}
            onCanvasClick={handleCanvasClick}
            onNodeMouseDown={handleNodeMouseDown}
            onOutputPortMouseDown={handleOutputPortMouseDown}
            onInputPortMouseUp={handleInputPortMouseUp}
            onNodeSelect={setSelectedNodeId}
            onDeleteConnection={handleDeleteConnection}
          />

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

        <PropertiesPanel
          selectedNode={selectedNode}
          onConfigUpdate={handleConfigUpdate}
          onDeleteNode={handleDeleteNode}
          connectionCount={nodeConnectionCount}
        />
      </div>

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
          workflows={savedWorkflows}
          onLoad={handleLoad}
          onDelete={handleDeleteWorkflow}
          onClose={() => setShowLoad(false)}
        />
      )}
    </div>
  );
}
