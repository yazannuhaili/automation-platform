import {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell,
  Trash2, Settings2, Info, Link2,
} from 'lucide-react';
import type { WorkflowNode, NodeConfig } from '../types';
import { NODE_DEFINITIONS } from '../constants';

const ICON_MAP: Record<string, React.ElementType> = {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell,
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  idle:    { label: 'Idle',    color: 'text-gray-500' },
  pending: { label: 'Pending', color: 'text-amber-500' },
  running: { label: 'Running', color: 'text-blue-500' },
  success: { label: 'Success', color: 'text-green-500' },
  error:   { label: 'Error',   color: 'text-red-500' },
};

interface PropertiesPanelProps {
  selectedNode: WorkflowNode | null;
  onConfigUpdate: (nodeId: string, config: Partial<NodeConfig>) => void;
  onDeleteNode: (nodeId: string) => void;
  connectionCount: number;
}

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#06b6d4', '#6366f1', '#a855f7', '#ec4899',
  '#1e293b', '#64748b',
];

// Shared field components
function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ fontSize: 12 }} className="font-medium text-gray-600 block mb-1.5">
      {children}
    </label>
  );
}

function TextInput({ value, onChange, placeholder }: {
  value: string; onChange: (v: string) => void; placeholder?: string;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-gray-800 placeholder:text-gray-300 outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-200 transition-colors"
      style={{ fontSize: 12 }}
    />
  );
}

function TextareaInput({ value, onChange, placeholder, rows = 3 }: {
  value: string; onChange: (v: string) => void; placeholder?: string; rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-gray-800 placeholder:text-gray-300 outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-200 resize-none transition-colors"
      style={{ fontSize: 12 }}
    />
  );
}

function SelectInput({ value, onChange, options }: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-gray-800 outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-200 transition-colors cursor-pointer"
      style={{ fontSize: 12 }}
    >
      {options.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

function NumberInput({ value, onChange, placeholder, min }: {
  value: number | undefined; onChange: (v: number) => void; placeholder?: string; min?: number;
}) {
  return (
    <input
      type="number"
      value={value ?? ''}
      onChange={e => onChange(parseFloat(e.target.value) || 0)}
      placeholder={placeholder}
      min={min}
      className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-gray-800 placeholder:text-gray-300 outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-200 transition-colors"
      style={{ fontSize: 12 }}
    />
  );
}

function SectionDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 border-t border-gray-100" />
      <span style={{ fontSize: 10 }} className="text-gray-300 uppercase tracking-widest font-semibold">{label}</span>
      <div className="flex-1 border-t border-gray-100" />
    </div>
  );
}

// ─── Node-specific config renderers ────────────────────────────────────────

function LogConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <div>
      <FieldLabel>Message Text</FieldLabel>
      <TextareaInput
        value={node.config.text || ''}
        onChange={v => upd({ text: v })}
        placeholder="Enter message text…"
      />
    </div>
  );
}

function ColorConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <>
      <div>
        <FieldLabel>Message Text</FieldLabel>
        <TextareaInput
          value={node.config.text || ''}
          onChange={v => upd({ text: v })}
          placeholder="Enter message text…"
        />
      </div>
      <div>
        <FieldLabel>Print Color</FieldLabel>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={node.config.color || '#6366f1'}
              onChange={e => upd({ color: e.target.value })}
              className="w-10 h-9 rounded-lg border border-gray-200 cursor-pointer p-0.5 bg-white"
            />
            <input
              type="text"
              value={node.config.color || '#6366f1'}
              onChange={e => {
                const val = e.target.value;
                if (/^#[0-9a-fA-F]{0,6}$/.test(val)) upd({ color: val });
              }}
              placeholder="#6366f1"
              className="flex-1 px-2.5 py-2 rounded-lg border border-gray-200 bg-white text-gray-800 font-mono placeholder:text-gray-300 outline-none focus:border-indigo-400 transition-colors"
              style={{ fontSize: 12 }}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_COLORS.map(c => (
              <button
                key={c}
                onClick={() => upd({ color: c })}
                title={c}
                className="w-6 h-6 rounded-md border-2 transition-transform hover:scale-110"
                style={{ backgroundColor: c, borderColor: node.config.color === c ? '#6366f1' : 'transparent' }}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function WaitConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <div>
      <FieldLabel>Duration</FieldLabel>
      <div className="flex gap-2">
        <NumberInput
          value={node.config.duration}
          onChange={v => upd({ duration: v })}
          placeholder="1"
          min={0}
        />
        <SelectInput
          value={node.config.timeUnit || 's'}
          onChange={v => upd({ timeUnit: v as any })}
          options={[
            { value: 'ms', label: 'ms' },
            { value: 's', label: 'sec' },
            { value: 'm', label: 'min' },
            { value: 'h', label: 'hr' },
          ]}
        />
      </div>
      <p style={{ fontSize: 11 }} className="text-gray-400 mt-1.5">
        Pauses execution for the specified duration before proceeding.
      </p>
    </div>
  );
}

function SetVariableConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <>
      <div>
        <FieldLabel>Variable Name</FieldLabel>
        <TextInput
          value={node.config.varName || ''}
          onChange={v => upd({ varName: v })}
          placeholder="myVariable"
        />
      </div>
      <div>
        <FieldLabel>Value</FieldLabel>
        <TextInput
          value={node.config.varValue || ''}
          onChange={v => upd({ varValue: v })}
          placeholder="Enter value…"
        />
        <p style={{ fontSize: 11 }} className="text-gray-400 mt-1.5">
          If an input is connected, the connected value will override this.
        </p>
      </div>
    </>
  );
}

function GetVariableConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <div>
      <FieldLabel>Variable Name</FieldLabel>
      <TextInput
        value={node.config.varName || ''}
        onChange={v => upd({ varName: v })}
        placeholder="myVariable"
      />
      <p style={{ fontSize: 11 }} className="text-gray-400 mt-1.5">
        Reads the value of the named variable from the workflow context.
      </p>
    </div>
  );
}

function ConditionConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <>
      <div>
        <FieldLabel>Left Value</FieldLabel>
        <TextInput
          value={node.config.leftValue || ''}
          onChange={v => upd({ leftValue: v })}
          placeholder="Left operand…"
        />
      </div>
      <div>
        <FieldLabel>Operator</FieldLabel>
        <SelectInput
          value={node.config.operator || '=='}
          onChange={v => upd({ operator: v })}
          options={[
            { value: '==', label: '== equals' },
            { value: '!=', label: '!= not equals' },
            { value: '>', label: '> greater than' },
            { value: '<', label: '< less than' },
            { value: '>=', label: '>= greater or equal' },
            { value: '<=', label: '<= less or equal' },
            { value: 'contains', label: 'contains' },
            { value: 'starts-with', label: 'starts with' },
            { value: 'ends-with', label: 'ends with' },
          ]}
        />
      </div>
      <div>
        <FieldLabel>Right Value</FieldLabel>
        <TextInput
          value={node.config.rightValue || ''}
          onChange={v => upd({ rightValue: v })}
          placeholder="Right operand…"
        />
      </div>
      <div className="flex gap-2">
        <div className="flex-1 px-2.5 py-2 rounded-lg border border-green-200 bg-green-50 text-center">
          <div className="w-2 h-2 rounded-full bg-green-400 mx-auto mb-1" />
          <span style={{ fontSize: 10 }} className="text-green-600 font-semibold">TRUE path</span>
        </div>
        <div className="flex-1 px-2.5 py-2 rounded-lg border border-red-200 bg-red-50 text-center">
          <div className="w-2 h-2 rounded-full bg-red-400 mx-auto mb-1" />
          <span style={{ fontSize: 10 }} className="text-red-500 font-semibold">FALSE path</span>
        </div>
      </div>
    </>
  );
}

function TransformConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  const op = node.config.operation || 'uppercase';
  return (
    <>
      <div>
        <FieldLabel>Operation</FieldLabel>
        <SelectInput
          value={op}
          onChange={v => upd({ operation: v })}
          options={[
            { value: 'uppercase', label: 'UPPERCASE' },
            { value: 'lowercase', label: 'lowercase' },
            { value: 'trim', label: 'Trim whitespace' },
            { value: 'reverse', label: 'Reverse' },
            { value: 'replace', label: 'Find & Replace' },
            { value: 'append', label: 'Append text' },
            { value: 'prepend', label: 'Prepend text' },
          ]}
        />
      </div>
      {op === 'replace' && (
        <>
          <div>
            <FieldLabel>Find</FieldLabel>
            <TextInput
              value={node.config.searchValue || ''}
              onChange={v => upd({ searchValue: v })}
              placeholder="Text to find…"
            />
          </div>
          <div>
            <FieldLabel>Replace with</FieldLabel>
            <TextInput
              value={node.config.replaceValue || ''}
              onChange={v => upd({ replaceValue: v })}
              placeholder="Replacement text…"
            />
          </div>
        </>
      )}
      {op === 'append' && (
        <div>
          <FieldLabel>Append Text</FieldLabel>
          <TextInput
            value={node.config.appendValue || ''}
            onChange={v => upd({ appendValue: v })}
            placeholder="Text to append…"
          />
        </div>
      )}
      {op === 'prepend' && (
        <div>
          <FieldLabel>Prepend Text</FieldLabel>
          <TextInput
            value={node.config.prependValue || ''}
            onChange={v => upd({ prependValue: v })}
            placeholder="Text to prepend…"
          />
        </div>
      )}
    </>
  );
}

function ApiRequestConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <>
      <div>
        <FieldLabel>Method</FieldLabel>
        <SelectInput
          value={node.config.method || 'GET'}
          onChange={v => upd({ method: v })}
          options={[
            { value: 'GET', label: 'GET' },
            { value: 'POST', label: 'POST' },
            { value: 'PUT', label: 'PUT' },
            { value: 'PATCH', label: 'PATCH' },
            { value: 'DELETE', label: 'DELETE' },
          ]}
        />
      </div>
      <div>
        <FieldLabel>URL</FieldLabel>
        <TextInput
          value={node.config.url || ''}
          onChange={v => upd({ url: v })}
          placeholder="https://api.example.com/endpoint"
        />
      </div>
      <div>
        <FieldLabel>Headers (JSON)</FieldLabel>
        <TextareaInput
          value={node.config.headers || ''}
          onChange={v => upd({ headers: v })}
          placeholder={'{\n  "Content-Type": "application/json"\n}'}
          rows={3}
        />
      </div>
      {(node.config.method === 'POST' || node.config.method === 'PUT' || node.config.method === 'PATCH') && (
        <div>
          <FieldLabel>Request Body (JSON)</FieldLabel>
          <TextareaInput
            value={node.config.body || ''}
            onChange={v => upd({ body: v })}
            placeholder={'{\n  "key": "value"\n}'}
            rows={4}
          />
        </div>
      )}
      <div className="flex gap-2">
        <div className="flex-1 px-2.5 py-2 rounded-lg border border-blue-200 bg-blue-50 text-center">
          <span style={{ fontSize: 10 }} className="text-blue-600 font-semibold">Response port</span>
        </div>
        <div className="flex-1 px-2.5 py-2 rounded-lg border border-red-200 bg-red-50 text-center">
          <span style={{ fontSize: 10 }} className="text-red-500 font-semibold">Error port</span>
        </div>
      </div>
    </>
  );
}

function MathConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  const op = node.config.mathOperation || 'add';
  const needsOperand = !['round', 'abs', 'ceil', 'floor'].includes(op);
  return (
    <>
      <div>
        <FieldLabel>Operation</FieldLabel>
        <SelectInput
          value={op}
          onChange={v => upd({ mathOperation: v })}
          options={[
            { value: 'add', label: 'Add (+)' },
            { value: 'subtract', label: 'Subtract (−)' },
            { value: 'multiply', label: 'Multiply (×)' },
            { value: 'divide', label: 'Divide (÷)' },
            { value: 'modulo', label: 'Modulo (%)' },
            { value: 'power', label: 'Power (^)' },
            { value: 'round', label: 'Round (≈)' },
            { value: 'abs', label: 'Absolute value |x|' },
            { value: 'ceil', label: 'Ceiling ⌈x⌉' },
            { value: 'floor', label: 'Floor ⌊x⌋' },
          ]}
        />
      </div>
      {needsOperand && (
        <div>
          <FieldLabel>Operand</FieldLabel>
          <NumberInput
            value={node.config.operand}
            onChange={v => upd({ operand: v })}
            placeholder="0"
          />
        </div>
      )}
    </>
  );
}

function MergeConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <div>
      <FieldLabel>Separator</FieldLabel>
      <TextInput
        value={node.config.separator ?? ', '}
        onChange={v => upd({ separator: v })}
        placeholder=", "
      />
      <p style={{ fontSize: 11 }} className="text-gray-400 mt-1.5">
        String placed between the two concatenated inputs.
      </p>
    </div>
  );
}

function DebugConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <div>
      <FieldLabel>Label</FieldLabel>
      <TextInput
        value={node.config.label || ''}
        onChange={v => upd({ label: v })}
        placeholder="Debug label…"
      />
      <p style={{ fontSize: 11 }} className="text-gray-400 mt-1.5">
        Logs the input value with this label for debugging.
      </p>
    </div>
  );
}

function AlertConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  const type = node.config.alertType || 'info';
  const typeColors: Record<string, { bg: string; border: string; text: string }> = {
    info:    { bg: 'bg-blue-50',   border: 'border-blue-200',  text: 'text-blue-600' },
    success: { bg: 'bg-green-50',  border: 'border-green-200', text: 'text-green-600' },
    warning: { bg: 'bg-amber-50',  border: 'border-amber-200', text: 'text-amber-600' },
    error:   { bg: 'bg-red-50',    border: 'border-red-200',   text: 'text-red-600' },
  };
  const tc = typeColors[type];
  return (
    <>
      <div>
        <FieldLabel>Alert Type</FieldLabel>
        <div className="grid grid-cols-2 gap-1.5">
          {(['info', 'success', 'warning', 'error'] as const).map(t => (
            <button
              key={t}
              onClick={() => upd({ alertType: t })}
              className={`px-2.5 py-2 rounded-lg border text-center transition-all ${
                type === t
                  ? `${typeColors[t].bg} ${typeColors[t].border} ${typeColors[t].text} font-semibold`
                  : 'border-gray-200 text-gray-500 hover:bg-gray-50'
              }`}
              style={{ fontSize: 11 }}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>
      <div>
        <FieldLabel>Message</FieldLabel>
        <TextareaInput
          value={node.config.message || ''}
          onChange={v => upd({ message: v })}
          placeholder="Alert message…"
          rows={3}
        />
      </div>
      {/* Preview */}
      <div className={`flex items-start gap-2 px-3 py-2.5 rounded-lg border ${tc.bg} ${tc.border}`}>
        <Bell className={`w-3.5 h-3.5 ${tc.text} shrink-0 mt-0.5`} />
        <span style={{ fontSize: 11 }} className={tc.text}>
          {node.config.message || 'Alert message preview'}
        </span>
      </div>
    </>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────

export function PropertiesPanel({
  selectedNode, onConfigUpdate, onDeleteNode, connectionCount,
}: PropertiesPanelProps) {
  if (!selectedNode) {
    return (
      <aside className="w-64 flex flex-col bg-white border-l border-gray-200 shrink-0 overflow-hidden">
        <div className="px-4 pt-4 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Settings2 className="w-3.5 h-3.5 text-slate-400" />
            <span style={{ fontSize: 11 }} className="font-semibold text-slate-500 uppercase tracking-widest">
              Properties
            </span>
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center mb-3">
            <Settings2 className="w-5 h-5 text-gray-400" />
          </div>
          <p style={{ fontSize: 13 }} className="font-medium text-gray-400 mb-1">No node selected</p>
          <p style={{ fontSize: 11 }} className="text-gray-300 leading-relaxed">
            Click a node on the canvas to edit its settings
          </p>
        </div>
      </aside>
    );
  }

  const def = NODE_DEFINITIONS.find(d => d.type === selectedNode.type);
  if (!def) return null;

  const Icon = ICON_MAP[def.icon] || FileText;
  const st = STATUS_LABELS[selectedNode.status] || STATUS_LABELS.idle;
  const upd = (config: Partial<NodeConfig>) => onConfigUpdate(selectedNode.id, config);

  function renderConfigFields() {
    switch (selectedNode!.type) {
      case 'log':          return <LogConfig node={selectedNode!} upd={upd} />;
      case 'color':        return <ColorConfig node={selectedNode!} upd={upd} />;
      case 'wait':         return <WaitConfig node={selectedNode!} upd={upd} />;
      case 'set-variable': return <SetVariableConfig node={selectedNode!} upd={upd} />;
      case 'get-variable': return <GetVariableConfig node={selectedNode!} upd={upd} />;
      case 'condition':    return <ConditionConfig node={selectedNode!} upd={upd} />;
      case 'transform':    return <TransformConfig node={selectedNode!} upd={upd} />;
      case 'api-request':  return <ApiRequestConfig node={selectedNode!} upd={upd} />;
      case 'math':         return <MathConfig node={selectedNode!} upd={upd} />;
      case 'merge':        return <MergeConfig node={selectedNode!} upd={upd} />;
      case 'debug':        return <DebugConfig node={selectedNode!} upd={upd} />;
      case 'alert':        return <AlertConfig node={selectedNode!} upd={upd} />;
      default:             return null;
    }
  }

  return (
    <aside className="w-64 flex flex-col bg-white border-l border-gray-200 shrink-0 overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-2 mb-3">
          <Settings2 className="w-3.5 h-3.5 text-slate-400" />
          <span style={{ fontSize: 11 }} className="font-semibold text-slate-500 uppercase tracking-widest">
            Properties
          </span>
        </div>
        {/* Node type card */}
        <div className="flex items-center gap-2.5 p-2.5 rounded-xl border border-gray-100 bg-gray-50">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
               style={{ backgroundColor: def.bgColor }}>
            <Icon className="w-4 h-4" style={{ color: def.color }} />
          </div>
          <div className="min-w-0 flex-1">
            <div style={{ fontSize: 13 }} className="font-semibold text-gray-800">{def.label}</div>
            <div style={{ fontSize: 11 }} className={`${st.color} font-medium`}>{st.label}</div>
          </div>
          <div
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: def.color }}
            title={def.category}
          />
        </div>
      </div>

      {/* Scrollable config area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Meta info */}
        <div className="grid grid-cols-2 gap-2">
          <div className="px-2.5 py-2 rounded-lg bg-gray-50 border border-gray-100">
            <div className="flex items-center gap-1 mb-0.5">
              <Info className="w-2.5 h-2.5 text-gray-400" />
              <span style={{ fontSize: 10 }} className="text-gray-400 uppercase tracking-wide font-semibold">Category</span>
            </div>
            <span style={{ fontSize: 11 }} className="text-gray-600 font-medium">{def.category}</span>
          </div>
          <div className="px-2.5 py-2 rounded-lg bg-gray-50 border border-gray-100">
            <div className="flex items-center gap-1 mb-0.5">
              <Link2 className="w-2.5 h-2.5 text-gray-400" />
              <span style={{ fontSize: 10 }} className="text-gray-400 uppercase tracking-wide font-semibold">Connected</span>
            </div>
            <span style={{ fontSize: 11 }} className="text-gray-600 font-medium">{connectionCount}</span>
          </div>
        </div>

        <SectionDivider label="Configuration" />

        {/* Type-specific config */}
        <div className="space-y-3">
          {renderConfigFields()}
        </div>

        <SectionDivider label="Ports" />

        {/* Port info */}
        <div className="space-y-1.5">
          {def.inputs.map(p => (
            <div key={`in-${p.id}`} className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-gray-50">
              <div className="w-2.5 h-2.5 rounded-full border-2 shrink-0" style={{ borderColor: def.color }} />
              <span style={{ fontSize: 11 }} className="text-gray-500 flex-1">↓ {p.label}</span>
              <span style={{ fontSize: 10 }} className="text-gray-300 font-mono">{p.type}</span>
            </div>
          ))}
          {def.outputs.map((p, i) => {
            const isSpecial = (selectedNode.type === 'condition' && p.id === 'false') ||
                              (selectedNode.type === 'api-request' && p.id === 'error');
            const dotColor = selectedNode.type === 'condition'
              ? (p.id === 'true' ? '#22c55e' : '#ef4444')
              : selectedNode.type === 'api-request' && p.id === 'error'
              ? '#ef4444'
              : def.color;
            return (
              <div key={`out-${p.id}`} className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-gray-50">
                <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
                <span style={{ fontSize: 11 }} className="text-gray-500 flex-1">↑ {p.label}</span>
                <span style={{ fontSize: 10 }} className="text-gray-300 font-mono">{p.type}</span>
              </div>
            );
          })}
        </div>

        {/* Node ID (collapsed/small) */}
        <div className="px-2.5 py-1.5 rounded-lg bg-gray-50 border border-gray-100">
          <span style={{ fontSize: 9 }} className="text-gray-300 font-mono break-all">{selectedNode.id}</span>
        </div>
      </div>

      {/* Delete button */}
      <div className="p-4 border-t border-gray-100">
        <button
          onClick={() => onDeleteNode(selectedNode.id)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 hover:border-red-300 transition-colors"
          style={{ fontSize: 12 }}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete Node
        </button>
      </div>
    </aside>
  );
}
