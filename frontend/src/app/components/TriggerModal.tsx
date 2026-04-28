import { useState } from 'react';
import { X, Zap, Clock, Globe, Radio, CheckCircle2, Copy } from 'lucide-react';
import type { TriggerType } from '../types';

export interface TriggerConfig {
  scheduleInterval: number;
  scheduleUnit: 'minutes' | 'hours' | 'days';
  webhookPath: string;
  eventName: string;
}

interface TriggerModalProps {
  currentTrigger: TriggerType;
  currentConfig?: Partial<TriggerConfig>;
  onSave: (type: TriggerType, config: TriggerConfig) => void;
  onClose: () => void;
}

const TRIGGER_TABS: {
  type: TriggerType;
  label: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  darkBg: string;
  description: string;
}[] = [
  {
    type: 'manual',
    label: 'Manual',
    icon: Zap,
    color: '#6c6a64',
    bg: '#f5f0e8',
    darkBg: '#252320',
    description: 'Run manually by clicking the Run button in the header. Ideal for testing and on-demand execution.',
  },
  {
    type: 'scheduled',
    label: 'Scheduled',
    icon: Clock,
    color: '#5db8a6',
    bg: '#edf8f6',
    darkBg: '#1a2e2b',
    description: 'Run automatically at a specified time interval. Perfect for recurring data processing tasks.',
  },
  {
    type: 'webhook',
    label: 'Webhook',
    icon: Globe,
    color: '#3b6fd4',
    bg: '#eef3fd',
    darkBg: '#1a2030',
    description: 'Triggered by an incoming HTTP POST request. Use this to integrate with external systems.',
  },
  {
    type: 'event',
    label: 'Event',
    icon: Radio,
    color: '#e8a55a',
    bg: '#fdf5e6',
    darkBg: '#2a2010',
    description: 'Fires when a named event is emitted by your application or another workflow.',
  },
];

export function TriggerModal({ currentTrigger, currentConfig, onSave, onClose }: TriggerModalProps) {
  const [selected, setSelected] = useState<TriggerType>(currentTrigger);
  const [interval, setInterval] = useState(currentConfig?.scheduleInterval ?? 15);
  const [unit, setUnit] = useState<'minutes' | 'hours' | 'days'>(currentConfig?.scheduleUnit ?? 'minutes');
  const [webhookPath, setWebhookPath] = useState(currentConfig?.webhookPath ?? '/webhook/my-workflow');
  const [eventName, setEventName] = useState(currentConfig?.eventName ?? 'workflow.trigger');
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = () => {
    onSave(selected, { scheduleInterval: interval, scheduleUnit: unit, webhookPath, eventName });
  };

  const tab = TRIGGER_TABS.find(t => t.type === selected)!;
  const TabIcon = tab.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{ background: 'rgba(20,20,19,0.55)', backdropFilter: 'blur(6px)' }}
    >
      <div className="bg-[#faf9f5] dark:bg-[#1f1e1b] rounded-2xl shadow-2xl border border-[#e6dfd8] dark:border-white/[0.07] w-full max-w-lg transition-colors duration-200 overflow-hidden">

        {/* Header */}
        <div className="flex items-center gap-3 px-6 pt-6 pb-4 border-b border-[#e6dfd8] dark:border-white/[0.07]">
          <div className="w-9 h-9 rounded-xl bg-[#3b6fd4]/10 dark:bg-[#3b6fd4]/15 flex items-center justify-center shrink-0">
            <Zap className="text-[#3b6fd4]" style={{ width: 18, height: 18 }} />
          </div>
          <div className="flex-1 min-w-0">
            <h2 style={{ fontSize: 16, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.01em', fontWeight: 500 }} className="text-[#141413] dark:text-[#faf9f5]">
              Configure Trigger
            </h2>
            <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96]">
              Choose how and when this workflow activates
            </p>
          </div>
          <button onClick={onClose} className="text-[#a09d96] dark:text-[#6c6a64] hover:text-[#6c6a64] dark:hover:text-[#a09d96] transition-colors p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Trigger type tabs */}
        <div className="grid grid-cols-4 gap-2 p-4 border-b border-[#e6dfd8] dark:border-white/[0.07] bg-[#f5f0e8] dark:bg-[#181715]">
          {TRIGGER_TABS.map(t => {
            const Icon = t.icon;
            const isActive = selected === t.type;
            return (
              <button
                key={t.type}
                onClick={() => setSelected(t.type)}
                className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border transition-all ${
                  isActive
                    ? 'border-[#3b6fd4] bg-[#faf9f5] dark:bg-[#1f1e1b] shadow-sm'
                    : 'border-transparent bg-[#faf9f5]/60 dark:bg-[#252320]/60 hover:border-[#3b6fd4]/30 hover:bg-[#faf9f5] dark:hover:bg-[#252320]'
                }`}
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
                  style={{ backgroundColor: isActive ? t.bg : 'transparent' }}
                >
                  <Icon className="w-4 h-4 transition-colors" style={{ color: isActive ? t.color : '#a09d96' }} />
                </div>
                <span
                  style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }}
                  className={`font-medium transition-colors ${isActive ? 'text-[#3b6fd4]' : 'text-[#6c6a64] dark:text-[#a09d96]'}`}
                >
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Config content */}
        <div className="p-6 space-y-4">
          {/* Description callout */}
          <div
            className="flex items-start gap-3 p-3.5 rounded-xl border"
            style={{ backgroundColor: tab.bg, borderColor: `${tab.color}25` }}
          >
            <TabIcon className="w-4 h-4 mt-0.5 shrink-0" style={{ color: tab.color }} />
            <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif', color: tab.color, lineHeight: 1.55 }}>
              {tab.description}
            </p>
          </div>

          {/* Manual — no config */}
          {selected === 'manual' && (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#f5f0e8] dark:bg-[#252320] border border-[#e6dfd8] dark:border-white/[0.07] flex items-center justify-center">
                <Zap className="w-5 h-5 text-[#a09d96]" />
              </div>
              <p style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }} className="text-[#6c6a64] dark:text-[#a09d96] max-w-xs leading-relaxed">
                No configuration needed. Click <strong className="text-[#141413] dark:text-[#faf9f5]">Run</strong> in the header to execute this workflow manually.
              </p>
            </div>
          )}

          {/* Scheduled */}
          {selected === 'scheduled' && (
            <div className="space-y-3">
              <div>
                <label style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="font-medium text-[#6c6a64] dark:text-[#a09d96] block mb-1.5">
                  Run every
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={interval}
                    onChange={e => setInterval(Math.max(1, parseInt(e.target.value) || 1))}
                    min={1}
                    className="w-24 px-3 py-2 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#252320] text-[#141413] dark:text-[#faf9f5] outline-none focus:border-[#3b6fd4] focus:ring-1 focus:ring-[#3b6fd4]/20 transition-colors"
                    style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
                  />
                  <select
                    value={unit}
                    onChange={e => setUnit(e.target.value as any)}
                    className="flex-1 px-3 py-2 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#252320] text-[#141413] dark:text-[#faf9f5] outline-none focus:border-[#3b6fd4] transition-colors cursor-pointer"
                    style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
                  >
                    <option value="minutes">Minutes</option>
                    <option value="hours">Hours</option>
                    <option value="days">Days</option>
                  </select>
                </div>
                <p style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#a09d96] dark:text-[#6c6a64] mt-1.5">
                  Next run: in {interval} {unit} after activation
                </p>
              </div>
            </div>
          )}

          {/* Webhook */}
          {selected === 'webhook' && (
            <div className="space-y-3">
              <div>
                <label style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="font-medium text-[#6c6a64] dark:text-[#a09d96] block mb-1.5">
                  Webhook URL
                </label>
                <div className="flex gap-2">
                  <div
                    className="flex-1 flex items-center px-3 py-2 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#f5f0e8] dark:bg-[#252320] overflow-hidden"
                  >
                    <span style={{ fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }} className="text-[#6c6a64] dark:text-[#a09d96] truncate">
                      https://flowbuilder.app{webhookPath}
                    </span>
                  </div>
                  <button
                    onClick={() => handleCopy(`https://flowbuilder.app${webhookPath}`)}
                    title="Copy URL"
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] transition-colors shrink-0"
                  >
                    {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-[#5db872]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="font-medium text-[#6c6a64] dark:text-[#a09d96] block mb-1.5">
                  Path
                </label>
                <input
                  value={webhookPath}
                  onChange={e => setWebhookPath(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#252320] text-[#141413] dark:text-[#faf9f5] outline-none focus:border-[#3b6fd4] focus:ring-1 focus:ring-[#3b6fd4]/20 transition-colors"
                  style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}
                />
              </div>
            </div>
          )}

          {/* Event */}
          {selected === 'event' && (
            <div>
              <label style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="font-medium text-[#6c6a64] dark:text-[#a09d96] block mb-1.5">
                Event Name
              </label>
              <input
                value={eventName}
                onChange={e => setEventName(e.target.value)}
                placeholder="workflow.trigger"
                className="w-full px-3 py-2 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#252320] text-[#141413] dark:text-[#faf9f5] placeholder:text-[#c8bfb2] dark:placeholder:text-[#6c6a64] outline-none focus:border-[#3b6fd4] focus:ring-1 focus:ring-[#3b6fd4]/20 transition-colors"
                style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
              />
              <p style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#a09d96] dark:text-[#6c6a64] mt-1.5">
                Fires when <span className="font-mono text-[#141413] dark:text-[#faf9f5]">"{eventName}"</span> is emitted
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-2 px-6 pb-6">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-xl border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] transition-colors font-medium"
            style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#3b6fd4] hover:bg-[#2d56a8] text-white font-medium transition-colors flex items-center justify-center gap-2"
            style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
          >
            <Zap className="w-3.5 h-3.5" />
            Save Trigger
          </button>
        </div>
      </div>
    </div>
  );
}
