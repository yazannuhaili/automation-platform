import {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell, Zap,
  CheckCircle2, XCircle, Loader2, AlertCircle,
} from 'lucide-react';
import type { CSSProperties, MouseEvent as RMouseEvent, TouchEvent as RTouchEvent, ElementType } from 'react';
import type { WorkflowNode, ExecutionStatus } from '../types';
import { NODE_DEFINITIONS, NODE_WIDTH, PORT_Y_BASE, PORT_ROW_HEIGHT } from '../constants';

const ICON_MAP: Record<string, ElementType> = {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell, Zap,
};

const STATUS_DOT: Record<ExecutionStatus, string> = {
  idle:    'bg-[#c8bfb2]',
  pending: 'bg-amber-400',
  running: 'bg-[#5db8a6]',
  success: 'bg-[#5db872]',
  error:   'bg-[#c64545]',
};

const STATUS_RING: Record<ExecutionStatus, string> = {
  idle:    '',
  pending: '',
  running: 'ring-2 ring-[#5db8a6] ring-offset-1',
  success: 'ring-2 ring-[#5db872] ring-offset-1',
  error:   'ring-2 ring-[#c64545] ring-offset-1',
};

function getOutputPortColor(nodeType: string, portId: string, defaultColor: string): string {
  if (nodeType === 'condition') return portId === 'true' ? '#5db872' : '#c64545';
  if (nodeType === 'api-request' && portId === 'error') return '#c64545';
  return defaultColor;
}

function getOutputLabelColor(nodeType: string, portId: string): string | undefined {
  if (nodeType === 'condition') return portId === 'true' ? '#5db872' : '#c64545';
  if (nodeType === 'api-request' && portId === 'error') return '#c64545';
  return undefined;
}

interface NodeCardProps {
  node: WorkflowNode;
  isSelected: boolean;
  isDragging: boolean;
  isConnecting: boolean;
  onMouseDown: (e: RMouseEvent<HTMLDivElement>) => void;
  onTouchStart?: (e: RTouchEvent<HTMLDivElement>) => void;
  onOutputPortMouseDown: (e: RMouseEvent<HTMLDivElement>, nodeId: string, port: string, fromX: number, fromY: number) => void;
  onInputPortMouseUp: (e: RMouseEvent<HTMLDivElement>, nodeId: string, port: string) => void;
  onClick: () => void;
}

export function NodeCard({
  node, isSelected, isDragging, isConnecting,
  onMouseDown, onTouchStart, onOutputPortMouseDown, onInputPortMouseUp, onClick,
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
    ? 'ring-2 ring-[#3b6fd4] ring-offset-2'
    : STATUS_RING[node.status];

  return (
    <div
      style={cardStyle}
      className={`rounded-2xl bg-[#faf9f5] dark:bg-[#252320] transition-all duration-150 ${shadowClass} ${ringClass}`}
      onMouseDown={onMouseDown}
      onTouchStart={onTouchStart}
      onClick={e => { e.stopPropagation(); onClick(); }}
    >
      {/* Accent bar */}
      <div className="h-1 rounded-t-2xl" style={{ backgroundColor: def.color }} />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 h-11 border-b border-[#e6dfd8] dark:border-white/[0.07]">
        <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
             style={{ backgroundColor: def.bgColor }}>
          <Icon className="w-3.5 h-3.5" style={{ color: def.color }} />
        </div>
        <span style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="font-semibold text-[#141413] dark:text-[#faf9f5] flex-1 truncate">{def.label}</span>
        <div className="flex items-center gap-1 shrink-0">
          {node.status === 'running' && <Loader2 className="w-3 h-3 text-[#5db8a6] animate-spin" />}
          {node.status === 'success' && <CheckCircle2 className="w-3 h-3 text-[#5db872]" />}
          {node.status === 'error' && <XCircle className="w-3 h-3 text-[#c64545]" />}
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
              {input ? (
                <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#6c6a64] dark:text-[#a09d96] ml-2 truncate flex-1">
                  {input.label}
                  {input.type === 'text' && node.config.text && (
                    <span className="ml-1.5 text-[#c8bfb2] dark:text-[#6c6a64] italic truncate">
                      "{node.config.text.substring(0, 12)}{node.config.text.length > 12 ? '…' : ''}"
                    </span>
                  )}
                </span>
              ) : <div className="flex-1" />}
              {output && (
                <span
                  style={{ fontSize: 11, color: outputLabelColor ?? '#a09d96', fontFamily: 'Inter, sans-serif' }}
                  className="mr-2 shrink-0 font-medium"
                >
                  {output.label}
                </span>
              )}
            </div>
          );
        })}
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
            width: 14, height: 14,
            borderRadius: '50%',
            backgroundColor: isConnecting ? '#3b6fd4' : def.color,
            border: '2.5px solid #faf9f5',
            boxShadow: isConnecting ? `0 0 0 3px ${def.color}40` : '0 1px 3px rgba(20,20,19,0.2)',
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
            width: 14, height: 14,
            borderRadius: '50%',
            backgroundColor: getOutputPortColor(node.type, output.id, def.color),
            border: '2.5px solid #faf9f5',
            boxShadow: '0 1px 3px rgba(20,20,19,0.2)',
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

// ─── Config preview chips ────────────────────────────────────────────────────
function NodeConfigPreview({ node, nodeType }: { node: WorkflowNode; nodeType: string }) {
  const chipClass = 'mx-3 mt-0.5 flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#f5f0e8] dark:bg-[#1f1e1b] border border-[#e6dfd8] dark:border-white/[0.06]';
  const textClass = 'text-[#6c6a64] dark:text-[#a09d96] font-mono truncate';

  switch (nodeType) {
    case 'color':
      return node.config.color ? (
        <div className={chipClass}>
          <div className="w-3.5 h-3.5 rounded-full border border-[#e6dfd8] shrink-0" style={{ backgroundColor: node.config.color }} />
          <span style={{ fontSize: 11 }} className={textClass}>{node.config.color}</span>
        </div>
      ) : null;
    case 'wait':
      return (
        <div className={chipClass}>
          <Clock className="w-3 h-3 text-[#3b6fd4] shrink-0" />
          <span style={{ fontSize: 11 }} className={textClass}>{node.config.duration ?? 1}{node.config.timeUnit ?? 's'} delay</span>
        </div>
      );
    case 'set-variable':
      return (
        <div className={chipClass}>
          <span style={{ fontSize: 11 }} className={textClass + ' truncate'}>
            <span className="text-[#5db8a6]">{node.config.varName || 'var'}</span>
            {' = '}
            <span className="text-[#a09d96]">"{(node.config.varValue || '').substring(0, 10)}"</span>
          </span>
        </div>
      );
    case 'get-variable':
      return (
        <div className={chipClass}>
          <span style={{ fontSize: 11 }} className={textClass}>→ <span className="text-[#5db8a6]">{node.config.varName || 'variable'}</span></span>
        </div>
      );
    case 'condition':
      return (
        <div className={chipClass}>
          <span style={{ fontSize: 10 }} className={textClass + ' truncate'}>{node.config.leftValue || '?'} {node.config.operator || '=='} {node.config.rightValue || '?'}</span>
        </div>
      );
    case 'transform':
      return (
        <div className={chipClass}>
          <Wand2 className="w-3 h-3 text-[#5db872] shrink-0" />
          <span style={{ fontSize: 11 }} className="text-[#6c6a64] dark:text-[#a09d96] uppercase tracking-wide">{node.config.operation || 'uppercase'}</span>
        </div>
      );
    case 'api-request': {
      const host = (node.config.url || '').replace(/^https?:\/\//, '').split('/')[0];
      return (
        <div className={chipClass}>
          <span style={{ fontSize: 10 }} className="text-[#3b6fd4] font-bold shrink-0">{node.config.method || 'GET'}</span>
          <span style={{ fontSize: 10 }} className={textClass + ' truncate'}>{host || 'example.com'}</span>
        </div>
      );
    }
    case 'math': {
      const opSymbols: Record<string, string> = { add: '+', subtract: '−', multiply: '×', divide: '÷', modulo: '%', power: '^', round: '≈', abs: '|x|', ceil: '⌈⌉', floor: '⌊⌋' };
      const op = node.config.mathOperation || 'add';
      const needsOperand = !['round', 'abs', 'ceil', 'floor'].includes(op);
      return (
        <div className={chipClass}>
          <Calculator className="w-3 h-3 text-[#e8a55a] shrink-0" />
          <span style={{ fontSize: 11 }} className={textClass}>{opSymbols[op] || op}{needsOperand ? ` ${node.config.operand ?? 0}` : ''}</span>
        </div>
      );
    }
    case 'merge':
      return (
        <div className={chipClass}>
          <span style={{ fontSize: 11 }} className={textClass}>sep: <span className="text-[#3b6fd4]">"{node.config.separator ?? ', '}"</span></span>
        </div>
      );
    case 'debug':
      return (
        <div className={chipClass}>
          <Bug className="w-3 h-3 text-[#a09d96] shrink-0" />
          <span style={{ fontSize: 11 }} className={textClass + ' truncate'}>{node.config.label || 'Debug Output'}</span>
        </div>
      );
    case 'alert': {
      const colors: Record<string, string> = { info: '#5db8a6', success: '#5db872', warning: '#e8a55a', error: '#c64545' };
      const type = node.config.alertType || 'info';
      return (
        <div className={chipClass}>
          <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: colors[type] }} />
          <span style={{ fontSize: 11 }} className={textClass + ' truncate'}>{type.toUpperCase()}: {(node.config.message || 'Alert!').substring(0, 14)}</span>
        </div>
      );
    }
    default:
      return null;
  }
}