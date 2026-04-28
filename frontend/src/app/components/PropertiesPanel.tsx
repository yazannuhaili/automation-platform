import {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell, Zap,
  Trash2, Settings2, X, Link2, Globe as GlobeIcon, Radio,
  Play, Pause,
} from 'lucide-react';
import type { WorkflowNode, NodeConfig, TriggerType, WorkflowStatus } from '../types';
import { NODE_DEFINITIONS } from '../constants';

const ICON_MAP: Record<string, React.ElementType> = {
  FileText, Palette, Clock, Database, BookOpen, GitBranch,
  Wand2, Globe, Calculator, GitMerge, Bug, Bell, Zap,
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  idle:    { label: 'Idle',    color: 'text-[#a09d96]' },
  pending: { label: 'Pending', color: 'text-amber-500' },
  running: { label: 'Running', color: 'text-[#5db8a6]' },
  success: { label: 'Success', color: 'text-[#5db872]' },
  error:   { label: 'Error',   color: 'text-[#c64545]' },
};

const TRIGGER_META: Record<TriggerType, { label: string; color: string; bg: string; border: string; icon: React.ElementType; desc: string }> = {
  manual:    { label: 'Manual',    color: '#8e8b82', bg: '#f5f0e8', border: '#e6dfd8',   icon: Zap,       desc: 'Run manually via the Run button' },
  scheduled: { label: 'Scheduled', color: '#5db8a6', bg: '#edf8f6', border: '#5db8a640', icon: Clock,     desc: 'Runs automatically on a schedule' },
  webhook:   { label: 'Webhook',   color: '#3b6fd4', bg: '#eef3fd', border: '#3b6fd440', icon: GlobeIcon, desc: 'Triggered by incoming HTTP request' },
  event:     { label: 'Event',     color: '#e8a55a', bg: '#fdf5e6', border: '#e8a55a40', icon: Radio,     desc: 'Fires on a named application event' },
};

const WF_STATUS_META: Record<WorkflowStatus, { label: string; color: string; bg: string; border: string; dot: string; pulse: boolean }> = {
  draft:  { label: 'Draft',  color: '#8e8b82', bg: '#f5f0e8', border: '#e6dfd8',   dot: '#c8bfb2', pulse: false },
  active: { label: 'Active', color: '#5db872', bg: '#ecfdf5', border: '#5db87240', dot: '#5db872', pulse: true  },
  paused: { label: 'Paused', color: '#e8a55a', bg: '#fdf5e6', border: '#e8a55a40', dot: '#e8a55a', pulse: false },
};

const PRESET_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#06b6d4', '#6366f1', '#a855f7', '#ec4899',
  '#1e293b', '#64748b',
];

interface PropertiesPanelProps {
  selectedNode: WorkflowNode | null;
  onConfigUpdate: (nodeId: string, config: Partial<NodeConfig>) => void;
  onDeleteNode: (nodeId: string) => void;
  connectionCount: number;
  onClose?: () => void;
  // Workflow settings
  triggerType: TriggerType;
  workflowStatus: WorkflowStatus;
  workflowDescription: string;
  nodeCount: number;
  totalConnectionCount: number;
  onOpenTrigger: () => void;
  onActivate: () => void;
  onWorkflowDescriptionChange: (v: string) => void;
}

// ─── Shared field components ─────────────────────────────────────────────────

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="font-medium text-[#6c6a64] dark:text-[#a09d96] block mb-1.5">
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
      className="w-full px-3 py-2 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#1f1e1b] text-[#141413] dark:text-[#faf9f5] placeholder:text-[#c8bfb2] dark:placeholder:text-[#6c6a64] outline-none focus:border-[#3b6fd4] dark:focus:border-[#3b6fd4] focus:ring-1 focus:ring-[#3b6fd4]/20 transition-colors"
      style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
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
      className="w-full px-3 py-2 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#1f1e1b] text-[#141413] dark:text-[#faf9f5] placeholder:text-[#c8bfb2] dark:placeholder:text-[#6c6a64] outline-none focus:border-[#3b6fd4] dark:focus:border-[#3b6fd4] focus:ring-1 focus:ring-[#3b6fd4]/20 resize-none transition-colors"
      style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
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
      className="w-full px-3 py-2 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#1f1e1b] text-[#141413] dark:text-[#faf9f5] outline-none focus:border-[#3b6fd4] dark:focus:border-[#3b6fd4] focus:ring-1 focus:ring-[#3b6fd4]/20 transition-colors cursor-pointer"
      style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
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
      className="w-full px-3 py-2 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#1f1e1b] text-[#141413] dark:text-[#faf9f5] placeholder:text-[#c8bfb2] dark:placeholder:text-[#6c6a64] outline-none focus:border-[#3b6fd4] dark:focus:border-[#3b6fd4] focus:ring-1 focus:ring-[#3b6fd4]/20 transition-colors"
      style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
    />
  );
}

function SectionDivider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 border-t border-[#e6dfd8] dark:border-white/[0.07]" />
      <span style={{ fontSize: 10, fontFamily: 'Inter, sans-serif' }} className="text-[#c8bfb2] dark:text-[#6c6a64] uppercase tracking-widest font-semibold">{label}</span>
      <div className="flex-1 border-t border-[#e6dfd8] dark:border-white/[0.07]" />
    </div>
  );
}

// ─── Node-specific config renderers ─────────────────────────────────────────

function LogConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <div>
      <FieldLabel>Message Text</FieldLabel>
      <TextareaInput value={node.config.text || ''} onChange={v => upd({ text: v })} placeholder="Enter message text…" />
    </div>
  );
}

function ColorConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <>
      <div>
        <FieldLabel>Message Text</FieldLabel>
        <TextareaInput value={node.config.text || ''} onChange={v => upd({ text: v })} placeholder="Enter message text…" />
      </div>
      <div>
        <FieldLabel>Print Color</FieldLabel>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={node.config.color || '#3b6fd4'}
              onChange={e => upd({ color: e.target.value })}
              className="w-10 h-9 rounded-lg border border-[#e6dfd8] cursor-pointer p-0.5 bg-[#faf9f5]"
            />
            <input
              type="text"
              value={node.config.color || '#3b6fd4'}
              onChange={e => { const val = e.target.value; if (/^#[0-9a-fA-F]{0,6}$/.test(val)) upd({ color: val }); }}
              placeholder="#3b6fd4"
              className="flex-1 px-2.5 py-2 rounded-lg border border-[#e6dfd8] bg-[#faf9f5] text-[#141413] font-mono placeholder:text-[#c8bfb2] outline-none focus:border-[#3b6fd4] transition-colors"
              style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_COLORS.map(c => (
              <button
                key={c}
                onClick={() => upd({ color: c })}
                title={c}
                className="w-6 h-6 rounded-md border-2 transition-transform hover:scale-110"
                style={{ backgroundColor: c, borderColor: node.config.color === c ? '#3b6fd4' : 'transparent' }}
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
        <NumberInput value={node.config.duration} onChange={v => upd({ duration: v })} placeholder="1" min={0} />
        <SelectInput
          value={node.config.timeUnit || 's'}
          onChange={v => upd({ timeUnit: v as any })}
          options={[
            { value: 'ms', label: 'ms' }, { value: 's', label: 'sec' },
            { value: 'm', label: 'min' }, { value: 'h', label: 'hr' },
          ]}
        />
      </div>
      <p style={{ fontSize: 11 }} className="text-[#a09d96] dark:text-[#6c6a64] mt-1.5">Pauses execution before proceeding.</p>
    </div>
  );
}

function SetVariableConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <>
      <div>
        <FieldLabel>Variable Name</FieldLabel>
        <TextInput value={node.config.varName || ''} onChange={v => upd({ varName: v })} placeholder="myVariable" />
      </div>
      <div>
        <FieldLabel>Value</FieldLabel>
        <TextInput value={node.config.varValue || ''} onChange={v => upd({ varValue: v })} placeholder="Enter value…" />
        <p style={{ fontSize: 11 }} className="text-[#a09d96] dark:text-[#6c6a64] mt-1.5">Connected input overrides this value.</p>
      </div>
    </>
  );
}

function GetVariableConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <div>
      <FieldLabel>Variable Name</FieldLabel>
      <TextInput value={node.config.varName || ''} onChange={v => upd({ varName: v })} placeholder="myVariable" />
      <p style={{ fontSize: 11 }} className="text-[#a09d96] dark:text-[#6c6a64] mt-1.5">Reads the named variable from the workflow context.</p>
    </div>
  );
}

function ConditionConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <>
      <div>
        <FieldLabel>Left Value</FieldLabel>
        <TextInput value={node.config.leftValue || ''} onChange={v => upd({ leftValue: v })} placeholder="Left operand…" />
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
        <TextInput value={node.config.rightValue || ''} onChange={v => upd({ rightValue: v })} placeholder="Right operand…" />
      </div>
      <div className="flex gap-2">
        <div className="flex-1 px-2.5 py-2 rounded-lg border border-green-200 dark:border-green-800/50 bg-green-50 dark:bg-green-900/20 text-center">
          <div className="w-2 h-2 rounded-full bg-green-400 mx-auto mb-1" />
          <span style={{ fontSize: 10 }} className="text-green-600 dark:text-green-400 font-semibold">TRUE path</span>
        </div>
        <div className="flex-1 px-2.5 py-2 rounded-lg border border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-900/20 text-center">
          <div className="w-2 h-2 rounded-full bg-red-400 mx-auto mb-1" />
          <span style={{ fontSize: 10 }} className="text-red-500 dark:text-red-400 font-semibold">FALSE path</span>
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
            <TextInput value={node.config.searchValue || ''} onChange={v => upd({ searchValue: v })} placeholder="Text to find…" />
          </div>
          <div>
            <FieldLabel>Replace with</FieldLabel>
            <TextInput value={node.config.replaceValue || ''} onChange={v => upd({ replaceValue: v })} placeholder="Replacement text…" />
          </div>
        </>
      )}
      {op === 'append' && (
        <div>
          <FieldLabel>Append Text</FieldLabel>
          <TextInput value={node.config.appendValue || ''} onChange={v => upd({ appendValue: v })} placeholder="Text to append…" />
        </div>
      )}
      {op === 'prepend' && (
        <div>
          <FieldLabel>Prepend Text</FieldLabel>
          <TextInput value={node.config.prependValue || ''} onChange={v => upd({ prependValue: v })} placeholder="Text to prepend…" />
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
            { value: 'GET', label: 'GET' }, { value: 'POST', label: 'POST' },
            { value: 'PUT', label: 'PUT' }, { value: 'PATCH', label: 'PATCH' },
            { value: 'DELETE', label: 'DELETE' },
          ]}
        />
      </div>
      <div>
        <FieldLabel>URL</FieldLabel>
        <TextInput value={node.config.url || ''} onChange={v => upd({ url: v })} placeholder="https://api.example.com/endpoint" />
      </div>
      <div>
        <FieldLabel>Headers (JSON)</FieldLabel>
        <TextareaInput value={node.config.headers || ''} onChange={v => upd({ headers: v })} placeholder={'{\n  "Content-Type": "application/json"\n}'} rows={3} />
      </div>
      {(node.config.method === 'POST' || node.config.method === 'PUT' || node.config.method === 'PATCH') && (
        <div>
          <FieldLabel>Request Body (JSON)</FieldLabel>
          <TextareaInput value={node.config.body || ''} onChange={v => upd({ body: v })} placeholder={'{\n  "key": "value"\n}'} rows={4} />
        </div>
      )}
      <div className="flex gap-2">
        <div className="flex-1 px-2.5 py-2 rounded-lg border border-blue-200 dark:border-blue-800/50 bg-blue-50 dark:bg-blue-900/20 text-center">
          <span style={{ fontSize: 10 }} className="text-blue-600 dark:text-blue-400 font-semibold">Response port</span>
        </div>
        <div className="flex-1 px-2.5 py-2 rounded-lg border border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-900/20 text-center">
          <span style={{ fontSize: 10 }} className="text-red-500 dark:text-red-400 font-semibold">Error port</span>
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
            { value: 'add', label: 'Add (+)' }, { value: 'subtract', label: 'Subtract (−)' },
            { value: 'multiply', label: 'Multiply (×)' }, { value: 'divide', label: 'Divide (÷)' },
            { value: 'modulo', label: 'Modulo (%)' }, { value: 'power', label: 'Power (^)' },
            { value: 'round', label: 'Round (≈)' }, { value: 'abs', label: 'Absolute value |x|' },
            { value: 'ceil', label: 'Ceiling ⌈x⌉' }, { value: 'floor', label: 'Floor ⌊x⌋' },
          ]}
        />
      </div>
      {needsOperand && (
        <div>
          <FieldLabel>Operand</FieldLabel>
          <NumberInput value={node.config.operand} onChange={v => upd({ operand: v })} placeholder="0" />
        </div>
      )}
    </>
  );
}

function MergeConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <div>
      <FieldLabel>Separator</FieldLabel>
      <TextInput value={node.config.separator ?? ', '} onChange={v => upd({ separator: v })} placeholder=", " />
      <p style={{ fontSize: 11 }} className="text-[#a09d96] dark:text-[#6c6a64] mt-1.5">String placed between the two concatenated inputs.</p>
    </div>
  );
}

function DebugConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  return (
    <div>
      <FieldLabel>Label</FieldLabel>
      <TextInput value={node.config.label || ''} onChange={v => upd({ label: v })} placeholder="Debug label…" />
      <p style={{ fontSize: 11 }} className="text-[#a09d96] dark:text-[#6c6a64] mt-1.5">Logs the input value with this label.</p>
    </div>
  );
}

function AlertConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  const type = node.config.alertType || 'info';
  const typeColors: Record<string, { bg: string; border: string; text: string }> = {
    info:    { bg: 'bg-blue-50 dark:bg-blue-900/20',   border: 'border-blue-200 dark:border-blue-700/40',  text: 'text-blue-600 dark:text-blue-400'  },
    success: { bg: 'bg-green-50 dark:bg-green-900/20', border: 'border-green-200 dark:border-green-700/40', text: 'text-green-600 dark:text-green-400' },
    warning: { bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-700/40', text: 'text-amber-600 dark:text-amber-400' },
    error:   { bg: 'bg-red-50 dark:bg-red-900/20',    border: 'border-red-200 dark:border-red-700/40',    text: 'text-red-600 dark:text-red-400'    },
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
                  : 'border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#f5f0e8] dark:hover:bg-[#252320]'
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
        <TextareaInput value={node.config.message || ''} onChange={v => upd({ message: v })} placeholder="Alert message…" rows={3} />
      </div>
      <div className={`flex items-start gap-2 px-3 py-2.5 rounded-lg border ${tc.bg} ${tc.border}`}>
        <Bell className={`w-3.5 h-3.5 ${tc.text} shrink-0 mt-0.5`} />
        <span style={{ fontSize: 11 }} className={tc.text}>{node.config.message || 'Alert message preview'}</span>
      </div>
    </>
  );
}

function TriggerConfig({ node, upd }: { node: WorkflowNode; upd: (c: Partial<NodeConfig>) => void }) {
  const tt = node.config.triggerType || 'manual';
  const meta = TRIGGER_META[tt as TriggerType] || TRIGGER_META.manual;
  const TIcon = meta.icon;
  return (
    <>
      <div>
        <FieldLabel>Trigger Type</FieldLabel>
        <SelectInput
          value={tt}
          onChange={v => upd({ triggerType: v as TriggerType })}
          options={[
            { value: 'manual',    label: 'Manual — Run button' },
            { value: 'scheduled', label: 'Scheduled — Time-based' },
            { value: 'webhook',   label: 'Webhook — HTTP request' },
            { value: 'event',     label: 'Event — App event' },
          ]}
        />
        <div
          className="flex items-center gap-2 mt-2 p-2.5 rounded-lg border"
          style={{ backgroundColor: meta.bg, borderColor: meta.border }}
        >
          <TIcon className="w-3.5 h-3.5 shrink-0" style={{ color: meta.color }} />
          <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', color: meta.color }}>{meta.desc}</span>
        </div>
      </div>
      <div>
        <FieldLabel>Initial Payload (optional)</FieldLabel>
        <TextInput value={node.config.payload || ''} onChange={v => upd({ payload: v })} placeholder="Value passed to connected nodes…" />
      </div>
    </>
  );
}

// ─── Workflow Settings panel (shown when no node selected) ───────────────────

function WorkflowSettingsPanel({
  triggerType, workflowStatus, workflowDescription, nodeCount, totalConnectionCount,
  onOpenTrigger, onActivate, onWorkflowDescriptionChange, onClose,
}: {
  triggerType: TriggerType;
  workflowStatus: WorkflowStatus;
  workflowDescription: string;
  nodeCount: number;
  totalConnectionCount: number;
  onOpenTrigger: () => void;
  onActivate: () => void;
  onWorkflowDescriptionChange: (v: string) => void;
  onClose?: () => void;
}) {
  const tMeta = TRIGGER_META[triggerType];
  const wMeta = WF_STATUS_META[workflowStatus];
  const TIcon = tMeta.icon;

  return (
    <aside className="w-[272px] flex flex-col bg-[#faf9f5] dark:bg-[#181715] border-l border-[#e6dfd8] dark:border-white/[0.07] shrink-0 overflow-hidden transition-colors duration-200">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-[#e6dfd8] dark:border-white/[0.07] shrink-0">
        <div className="flex items-center gap-2">
          <Settings2 className="w-3.5 h-3.5 text-[#a09d96] dark:text-[#6c6a64]" />
          <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', letterSpacing: '0.1em' }} className="font-semibold text-[#6c6a64] dark:text-[#a09d96] uppercase flex-1">
            Workflow Settings
          </span>
          {onClose && (
            <button onClick={onClose} className="text-[#a09d96] hover:text-[#141413] dark:hover:text-[#faf9f5] transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">

        {/* Status + Activate */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', letterSpacing: '0.06em' }} className="font-semibold text-[#6c6a64] dark:text-[#a09d96] uppercase">
              Status
            </span>
            <div
              className="flex items-center gap-1.5 px-2 py-0.5 rounded-full border"
              style={{
                fontSize: 10,
                fontFamily: 'Inter, sans-serif',
                fontWeight: 600,
                color: wMeta.color,
                backgroundColor: wMeta.bg,
                borderColor: wMeta.border,
              }}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${wMeta.pulse ? 'animate-pulse' : ''}`} style={{ backgroundColor: wMeta.dot }} />
              {wMeta.label}
            </div>
          </div>

          <button
            onClick={onActivate}
            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium transition-colors ${
              workflowStatus === 'active'
                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                : 'bg-[#5db872] hover:bg-[#4aa35e] text-white'
            }`}
            style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
          >
            {workflowStatus === 'active'
              ? <><Pause className="w-3.5 h-3.5" /> Pause Workflow</>
              : <><Zap className="w-3.5 h-3.5" /> Activate Workflow</>
            }
          </button>
        </div>

        <SectionDivider label="Trigger" />

        {/* Trigger card */}
        <div className="space-y-2">
          <div
            className="flex items-center gap-3 p-3 rounded-xl border"
            style={{ backgroundColor: tMeta.bg, borderColor: tMeta.border }}
          >
            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-white/40">
              <TIcon className="w-4 h-4" style={{ color: tMeta.color }} />
            </div>
            <div className="flex-1 min-w-0">
              <div style={{ fontSize: 12, fontFamily: 'Inter, sans-serif', color: tMeta.color }} className="font-semibold">
                {tMeta.label}
              </div>
              <div style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', color: tMeta.color }} className="opacity-70 leading-snug mt-0.5">
                {tMeta.desc}
              </div>
            </div>
          </div>

          <button
            onClick={onOpenTrigger}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] hover:text-[#141413] dark:hover:text-[#faf9f5] transition-colors font-medium"
            style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
          >
            <Settings2 className="w-3.5 h-3.5" />
            Configure Trigger
          </button>
        </div>

        <SectionDivider label="Workflow" />

        {/* Stats */}
        <div className="grid grid-cols-2 gap-2">
          <div className="p-3 rounded-xl bg-[#f5f0e8] dark:bg-[#252320] border border-[#e6dfd8] dark:border-white/[0.07] text-center">
            <div style={{ fontSize: 22, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.02em' }} className="text-[#141413] dark:text-[#faf9f5]">
              {nodeCount}
            </div>
            <div style={{ fontSize: 10, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96] mt-0.5">Nodes</div>
          </div>
          <div className="p-3 rounded-xl bg-[#f5f0e8] dark:bg-[#252320] border border-[#e6dfd8] dark:border-white/[0.07] text-center">
            <div style={{ fontSize: 22, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.02em' }} className="text-[#141413] dark:text-[#faf9f5]">
              {totalConnectionCount}
            </div>
            <div style={{ fontSize: 10, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96] mt-0.5">Connections</div>
          </div>
        </div>

        <SectionDivider label="Details" />

        {/* Description */}
        <div>
          <FieldLabel>Description</FieldLabel>
          <TextareaInput
            value={workflowDescription}
            onChange={onWorkflowDescriptionChange}
            placeholder="Describe what this workflow does…"
            rows={3}
          />
        </div>

        {/* Empty state hint */}
        {nodeCount === 0 && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#eef3fd] dark:bg-[#3b6fd4]/10 border border-[#3b6fd4]/20">
            <Zap className="w-3.5 h-3.5 text-[#3b6fd4] shrink-0 mt-0.5" />
            <p style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#3b6fd4] leading-relaxed">
              Drag nodes from the left sidebar to start building your workflow.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function PropertiesPanel({
  selectedNode, onConfigUpdate, onDeleteNode, connectionCount, onClose,
  triggerType, workflowStatus, workflowDescription, nodeCount, totalConnectionCount,
  onOpenTrigger, onActivate, onWorkflowDescriptionChange,
}: PropertiesPanelProps) {

  if (!selectedNode) {
    return (
      <WorkflowSettingsPanel
        triggerType={triggerType}
        workflowStatus={workflowStatus}
        workflowDescription={workflowDescription}
        nodeCount={nodeCount}
        totalConnectionCount={totalConnectionCount}
        onOpenTrigger={onOpenTrigger}
        onActivate={onActivate}
        onWorkflowDescriptionChange={onWorkflowDescriptionChange}
        onClose={onClose}
      />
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
      case 'trigger':      return <TriggerConfig node={selectedNode!} upd={upd} />;
      default:             return null;
    }
  }

  return (
    <aside className="w-[272px] flex flex-col bg-[#faf9f5] dark:bg-[#181715] border-l border-[#e6dfd8] dark:border-white/[0.07] shrink-0 overflow-hidden transition-colors duration-200">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-[#e6dfd8] dark:border-white/[0.07] shrink-0">
        <div className="flex items-center gap-2 mb-3">
          <Settings2 className="w-3.5 h-3.5 text-[#a09d96] dark:text-[#6c6a64]" />
          <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', letterSpacing: '0.1em' }} className="font-semibold text-[#6c6a64] dark:text-[#a09d96] uppercase flex-1">
            Properties
          </span>
          {onClose && (
            <button onClick={onClose} className="text-[#a09d96] hover:text-[#141413] dark:hover:text-[#faf9f5] transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Node type card */}
        <div className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#e6dfd8] dark:border-white/[0.07] bg-[#f5f0e8] dark:bg-[#252320]">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: def.bgColor }}>
            <Icon className="w-4 h-4" style={{ color: def.color }} />
          </div>
          <div className="min-w-0 flex-1">
            <div style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }} className="font-semibold text-[#141413] dark:text-[#faf9f5]">{def.label}</div>
            <div style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className={`${st.color} font-medium`}>{st.label}</div>
          </div>
          <div className="flex flex-col items-end gap-0.5 shrink-0">
            <span style={{ fontSize: 9, fontFamily: 'Inter, sans-serif' }} className="px-1.5 py-0.5 rounded bg-[#faf9f5] dark:bg-[#181715] text-[#8e8b82] dark:text-[#6c6a64] font-medium border border-[#e6dfd8] dark:border-white/[0.06]">
              {def.category}
            </span>
            {connectionCount > 0 && (
              <span style={{ fontSize: 9, fontFamily: 'Inter, sans-serif' }} className="flex items-center gap-0.5 text-[#a09d96] dark:text-[#6c6a64]">
                <Link2 className="w-2.5 h-2.5" />
                {connectionCount}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Config fields */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <SectionDivider label="Configuration" />
        {renderConfigFields() ?? (
          <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#a09d96] dark:text-[#6c6a64] text-center py-4">
            No configuration options
          </p>
        )}
      </div>

      {/* Delete */}
      <div className="px-4 py-3 border-t border-[#e6dfd8] dark:border-white/[0.07] shrink-0">
        <button
          onClick={() => onDeleteNode(selectedNode.id)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-[#c64545]/30 text-[#c64545] hover:bg-red-50 dark:hover:bg-red-900/20 hover:border-[#c64545]/50 transition-colors font-medium"
          style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete Node
        </button>
      </div>
    </aside>
  );
}
