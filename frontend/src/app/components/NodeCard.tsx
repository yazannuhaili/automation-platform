import {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell,
  CheckCircle2, XCircle, Loader2, AlertCircle,
} from 'lucide-react';
import type { CSSProperties, MouseEvent as RMouseEvent, ElementType } from 'react';
import type { WorkflowNode, ExecutionStatus } from '../types';
import { NODE_DEFINITIONS, NODE_WIDTH, PORT_Y_BASE, PORT_ROW_HEIGHT } from '../constants';

const ICON_MAP: Record<string, ElementType> = {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell,
};

const STATUS_DOT: Record<ExecutionStatus, string> = {
  idle:    'bg-gray-300',
  pending: 'bg-amber-400',
  running: 'bg-blue-500',
  success: 'bg-green-500',
  error:   'bg-red-500',
};

const STATUS_RING: Record<ExecutionStatus, string> = {
  idle:    '',
  pending: '',
  running: 'ring-2 ring-blue-400 ring-offset-1',
  success: 'ring-2 ring-green-400 ring-offset-1',
  error:   'ring-2 ring-red-400 ring-offset-1',
};

// Output port color overrides for special node types
function getOutputPortColor(nodeType: string, portId: string, defaultColor: string): string {
  if (nodeType === 'condition') {
    return portId === 'true' ? '#22c55e' : '#ef4444';
  }
  if (nodeType === 'api-request') {
    return portId === 'error' ? '#ef4444' : defaultColor;
  }
  return defaultColor;
}

function getOutputLabelColor(nodeType: string, portId: string): string | undefined {
  if (nodeType === 'condition') {
    return portId === 'true' ? '#22c55e' : '#ef4444';
  }
  if (nodeType === 'api-request' && portId === 'error') {
    return '#ef4444';
  }
  return undefined;
}

interface NodeCardProps {
  node: WorkflowNode;
  isSelected: boolean;
  isDragging: boolean;
  isConnecting: boolean;
  onMouseDown: (e: RMouseEvent<HTMLDivElement>) => void;
  onOutputPortMouseDown: (e: RMouseEvent<HTMLDivElement>, nodeId: string, port: string, fromX: number, fromY: number) => void;
  onInputPortMouseUp: (e: RMouseEvent<HTMLDivElement>, nodeId: string, port: string) => void;
  onClick: () => void;
}

export function NodeCard({
  node, isSelected, isDragging, isConnecting,
  onMouseDown, onOutputPortMouseDown, onInputPortMouseUp, onClick,
}: NodeCardProps) {
  const def = NODE_DEFINITIONS.find(d => d.type === node.type);
  if (!def) return null;

  const Icon = ICON_MAP[def.icon] || FileText;
  const maxRows = Math.max(def.inputs.length, def.outputs.length);

  const cardStyle: CSSProperties = {
    position: 'absolute',
    left: node.position.x,
    top: node.position.y,
    width: NODE_WIDTH,
    zIndex: isSelected ? 10 : isDragging ? 20 : 1,
    userSelect: 'none',
  };

  const shadowClass = isDragging
    ? 'shadow-2xl scale-[1.03]'
    : isSelected
    ? 'shadow-xl'
    : 'shadow-md hover:shadow-lg';

  const ringClass = isSelected
    ? 'ring-2 ring-indigo-500 ring-offset-2'
    : STATUS_RING[node.status];

  return (
    <div
      style={cardStyle}
      className={`rounded-2xl bg-white transition-all duration-150 ${shadowClass} ${ringClass}`}
      onMouseDown={onMouseDown}
      onClick={e => { e.stopPropagation(); onClick(); }}
    >
      {/* Accent bar */}
      <div className="h-1 rounded-t-2xl" style={{ backgroundColor: def.color }} />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 h-11 border-b border-gray-100">
        <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
             style={{ backgroundColor: def.bgColor }}>
          <Icon className="w-3.5 h-3.5" style={{ color: def.color }} />
        </div>
        <span style={{ fontSize: 12 }} className="font-semibold text-gray-800 flex-1 truncate">{def.label}</span>
        {/* Status indicator */}
        <div className="flex items-center gap-1 shrink-0">
          {node.status === 'running' && <Loader2 className="w-3 h-3 text-blue-500 animate-spin" />}
          {node.status === 'success' && <CheckCircle2 className="w-3 h-3 text-green-500" />}
          {node.status === 'error' && <XCircle className="w-3 h-3 text-red-500" />}
          {node.status === 'pending' && <AlertCircle className="w-3 h-3 text-amber-400" />}
          <div className={`w-2 h-2 rounded-full ${STATUS_DOT[node.status]} ${node.status === 'running' ? 'animate-pulse' : ''}`} />
        </div>
      </div>

      {/* Port rows */}
      <div className="pt-2 pb-2 relative">
        {Array.from({ length: maxRows }).map((_, i) => {
          const input = def.inputs[i];
          const output = def.outputs[i];
          const outputLabelColor = output ? getOutputLabelColor(node.type, output.id) : undefined;
          return (
            <div key={i} className="flex items-center h-9 px-4">
              {/* Input label */}
              {input ? (
                <span style={{ fontSize: 11 }} className="text-gray-500 ml-2 truncate flex-1">
                  {input.label}
                  {input.type === 'text' && node.config.text && (
                    <span className="ml-1.5 text-gray-300 italic truncate">
                      "{node.config.text.substring(0, 12)}{node.config.text.length > 12 ? '…' : ''}"
                    </span>
                  )}
                </span>
              ) : <div className="flex-1" />}

              {/* Output label */}
              {output && (
                <span
                  style={{ fontSize: 11, color: outputLabelColor ?? '#9ca3af' }}
                  className="mr-2 shrink-0 font-medium"
                >
                  {output.label}
                </span>
              )}
            </div>
          );
        })}

        {/* Config preview chips */}
        <NodeConfigPreview node={node} nodeType={node.type} />
      </div>

      {/* Input port dots */}
      {def.inputs.map((input, i) => (
        <div
          key={`in-${input.id}`}
          title={`Input: ${input.label}`}
          style={{
            position: 'absolute',
            top: PORT_Y_BASE - 7 + i * PORT_ROW_HEIGHT,
            left: -7,
            width: 14,
            height: 14,
            borderRadius: '50%',
            backgroundColor: isConnecting ? '#818cf8' : def.color,
            border: '2.5px solid white',
            boxShadow: isConnecting ? `0 0 0 3px ${def.color}40` : '0 1px 3px rgba(0,0,0,0.2)',
            cursor: 'crosshair',
            zIndex: 10,
            transition: 'transform 0.1s, box-shadow 0.1s',
          }}
          onMouseUp={e => { e.stopPropagation(); onInputPortMouseUp(e, node.id, input.id); }}
          className="hover:scale-125"
        />
      ))}

      {/* Output port dots */}
      {def.outputs.map((output, i) => (
        <div
          key={`out-${output.id}`}
          title={`Output: ${output.label}`}
          style={{
            position: 'absolute',
            top: PORT_Y_BASE - 7 + i * PORT_ROW_HEIGHT,
            right: -7,
            width: 14,
            height: 14,
            borderRadius: '50%',
            backgroundColor: getOutputPortColor(node.type, output.id, def.color),
            border: '2.5px solid white',
            boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
            cursor: 'crosshair',
            zIndex: 10,
          }}
          onMouseDown={e => {
            e.stopPropagation();
            e.preventDefault();
            onOutputPortMouseDown(
              e, node.id, output.id,
              node.position.x + NODE_WIDTH,
              node.position.y + PORT_Y_BASE + i * PORT_ROW_HEIGHT,
            );
          }}
          className="hover:scale-125 transition-transform"
        />
      ))}
    </div>
  );
}

// ─── Config preview chips rendered below port rows ──────────────────────────
function NodeConfigPreview({ node, nodeType }: { node: WorkflowNode; nodeType: string }) {
  const chipClass = 'mx-3 mt-0.5 flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-gray-50 border border-gray-100';
  const textClass = 'text-gray-500 font-mono truncate';

  switch (nodeType) {
    case 'color':
      return node.config.color ? (
        <div className={chipClass}>
          <div className="w-3.5 h-3.5 rounded-full border border-gray-200 shrink-0"
               style={{ backgroundColor: node.config.color }} />
          <span style={{ fontSize: 11 }} className={textClass}>{node.config.color}</span>
        </div>
      ) : null;

    case 'wait':
      return (
        <div className={chipClass}>
          <Clock className="w-3 h-3 text-violet-400 shrink-0" />
          <span style={{ fontSize: 11 }} className={textClass}>
            {node.config.duration ?? 1}{node.config.timeUnit ?? 's'} delay
          </span>
        </div>
      );

    case 'set-variable':
      return (
        <div className={chipClass}>
          <span style={{ fontSize: 11 }} className={textClass + ' truncate'}>
            <span className="text-sky-500">{node.config.varName || 'var'}</span>
            {' = '}
            <span className="text-gray-400">"{(node.config.varValue || '').substring(0, 10)}"</span>
          </span>
        </div>
      );

    case 'get-variable':
      return (
        <div className={chipClass}>
          <span style={{ fontSize: 11 }} className={textClass}>
            → <span className="text-cyan-500">{node.config.varName || 'variable'}</span>
          </span>
        </div>
      );

    case 'condition':
      return (
        <div className={chipClass}>
          <span style={{ fontSize: 10 }} className={textClass + ' truncate'}>
            {node.config.leftValue || '?'} {node.config.operator || '=='} {node.config.rightValue || '?'}
          </span>
        </div>
      );

    case 'transform':
      return (
        <div className={chipClass}>
          <Wand2 className="w-3 h-3 text-emerald-400 shrink-0" />
          <span style={{ fontSize: 11 }} className="text-gray-500 uppercase tracking-wide">
            {node.config.operation || 'uppercase'}
          </span>
        </div>
      );

    case 'api-request': {
      const url = node.config.url || '';
      const host = url.replace(/^https?:\/\//, '').split('/')[0];
      return (
        <div className={chipClass}>
          <span style={{ fontSize: 10 }} className="text-blue-500 font-bold shrink-0">
            {node.config.method || 'GET'}
          </span>
          <span style={{ fontSize: 10 }} className={textClass + ' truncate'}>{host || 'example.com'}</span>
        </div>
      );
    }

    case 'math': {
      const opSymbols: Record<string, string> = {
        add: '+', subtract: '−', multiply: '×', divide: '÷',
        modulo: '%', power: '^', round: '≈', abs: '|x|', ceil: '⌈⌉', floor: '⌊⌋',
      };
      const op = node.config.mathOperation || 'add';
      const sym = opSymbols[op] || op;
      const needsOperand = !['round', 'abs', 'ceil', 'floor'].includes(op);
      return (
        <div className={chipClass}>
          <Calculator className="w-3 h-3 text-red-400 shrink-0" />
          <span style={{ fontSize: 11 }} className={textClass}>
            {sym}{needsOperand ? ` ${node.config.operand ?? 0}` : ''}
          </span>
        </div>
      );
    }

    case 'merge':
      return (
        <div className={chipClass}>
          <span style={{ fontSize: 11 }} className={textClass}>
            sep: <span className="text-purple-500">"{node.config.separator ?? ', '}"</span>
          </span>
        </div>
      );

    case 'debug':
      return (
        <div className={chipClass}>
          <Bug className="w-3 h-3 text-slate-400 shrink-0" />
          <span style={{ fontSize: 11 }} className={textClass + ' truncate'}>
            {node.config.label || 'Debug Output'}
          </span>
        </div>
      );

    case 'alert': {
      const colors: Record<string, string> = {
        info: '#3b82f6', success: '#22c55e', warning: '#f59e0b', error: '#ef4444',
      };
      const type = node.config.alertType || 'info';
      return (
        <div className={chipClass}>
          <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: colors[type] }} />
          <span style={{ fontSize: 11 }} className={textClass + ' truncate'}>
            {type.toUpperCase()}: {(node.config.message || 'Alert!').substring(0, 14)}
          </span>
        </div>
      );
    }

    default:
      return null;
  }
}
