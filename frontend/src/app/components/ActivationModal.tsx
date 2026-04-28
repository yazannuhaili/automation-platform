import { Zap, CheckCircle2, X, Clock, Globe, Radio, Pause, Play } from 'lucide-react';
import type { TriggerType, WorkflowStatus } from '../types';

interface ActivationModalProps {
  workflowName: string;
  triggerType: TriggerType;
  workflowStatus: WorkflowStatus;
  nodeCount: number;
  connectionCount: number;
  onConfirm: () => void;
  onClose: () => void;
}

const TRIGGER_INFO: Record<TriggerType, { label: string; color: string; bg: string; border: string; icon: React.ElementType }> = {
  manual:    { label: 'Manual',    color: '#6c6a64', bg: '#f5f0e8', border: '#e6dfd8', icon: Zap },
  scheduled: { label: 'Scheduled', color: '#5db8a6', bg: '#edf8f6', border: '#5db8a630', icon: Clock },
  webhook:   { label: 'Webhook',   color: '#3b6fd4', bg: '#eef3fd', border: '#3b6fd430', icon: Globe },
  event:     { label: 'Event',     color: '#e8a55a', bg: '#fdf5e6', border: '#e8a55a30', icon: Radio },
};

const ACTIVATION_BENEFITS = [
  'Workflow will respond to its configured trigger automatically',
  'Execution state updates in real time during each run',
  'You can pause, edit, or deactivate at any time',
];

export function ActivationModal({
  workflowName, triggerType, workflowStatus, nodeCount, connectionCount, onConfirm, onClose,
}: ActivationModalProps) {
  const isPausing = workflowStatus === 'active';
  const info = TRIGGER_INFO[triggerType];
  const TriggerIcon = info.icon;
  const isEmpty = nodeCount === 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{ background: 'rgba(20,20,19,0.55)', backdropFilter: 'blur(6px)' }}
    >
      <div className="bg-[#faf9f5] dark:bg-[#1f1e1b] rounded-2xl shadow-2xl border border-[#e6dfd8] dark:border-white/[0.07] w-full max-w-md transition-colors duration-200 overflow-hidden">

        {/* Colored top accent */}
        <div
          className="h-1"
          style={{ backgroundColor: isPausing ? '#e8a55a' : '#5db872' }}
        />

        {/* Header */}
        <div className="flex items-center gap-3 px-6 pt-5 pb-4 border-b border-[#e6dfd8] dark:border-white/[0.07]">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: isPausing ? '#fdf5e6' : '#ecfdf5' }}
          >
            {isPausing
              ? <Pause className="w-4.5 h-4.5 text-amber-500" style={{ width: 18, height: 18 }} />
              : <Play className="w-4.5 h-4.5 text-[#5db872] fill-[#5db872]" style={{ width: 18, height: 18 }} />
            }
          </div>
          <div className="flex-1">
            <h2
              style={{ fontSize: 16, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.01em', fontWeight: 500 }}
              className="text-[#141413] dark:text-[#faf9f5]"
            >
              {isPausing ? 'Pause Workflow' : 'Activate Workflow'}
            </h2>
            <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96]">
              {isPausing
                ? 'The workflow will stop running automatically'
                : 'Enable this workflow to run on its trigger'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-[#a09d96] dark:text-[#6c6a64] hover:text-[#6c6a64] dark:hover:text-[#a09d96] transition-colors p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">

          {/* Workflow summary card */}
          <div className="p-4 rounded-xl bg-[#f5f0e8] dark:bg-[#252320] border border-[#e6dfd8] dark:border-white/[0.07] space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-[#3b6fd4]/10 flex items-center justify-center shrink-0">
                <Zap className="w-3.5 h-3.5 text-[#3b6fd4]" />
              </div>
              <span
                style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
                className="font-semibold text-[#141413] dark:text-[#faf9f5] truncate"
              >
                {workflowName}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="text-center p-2.5 rounded-lg bg-[#faf9f5] dark:bg-[#1f1e1b] border border-[#e6dfd8] dark:border-white/[0.06]">
                <div
                  style={{ fontSize: 20, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.02em' }}
                  className="text-[#141413] dark:text-[#faf9f5]"
                >
                  {nodeCount}
                </div>
                <div style={{ fontSize: 10, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96] mt-0.5">
                  Nodes
                </div>
              </div>
              <div className="text-center p-2.5 rounded-lg bg-[#faf9f5] dark:bg-[#1f1e1b] border border-[#e6dfd8] dark:border-white/[0.06]">
                <div
                  style={{ fontSize: 20, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.02em' }}
                  className="text-[#141413] dark:text-[#faf9f5]"
                >
                  {connectionCount}
                </div>
                <div style={{ fontSize: 10, fontFamily: 'Inter, sans-serif' }} className="text-[#8e8b82] dark:text-[#a09d96] mt-0.5">
                  Links
                </div>
              </div>
              <div
                className="text-center p-2.5 rounded-lg border"
                style={{ backgroundColor: info.bg, borderColor: info.border }}
              >
                <TriggerIcon className="w-4 h-4 mx-auto mb-0.5" style={{ color: info.color }} />
                <div style={{ fontSize: 10, fontFamily: 'Inter, sans-serif', color: info.color }} className="font-semibold">
                  {info.label}
                </div>
              </div>
            </div>
          </div>

          {/* Empty workflow warning */}
          {isEmpty && !isPausing && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40">
              <span className="text-amber-500 shrink-0 mt-0.5">⚠️</span>
              <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-amber-700 dark:text-amber-400 leading-relaxed">
                Your workflow has no nodes. Add at least one node before activating.
              </p>
            </div>
          )}

          {/* Activation benefits */}
          {!isPausing && !isEmpty && (
            <div className="space-y-2">
              {ACTIVATION_BENEFITS.map((text, i) => (
                <div key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#5db872] shrink-0 mt-0.5" />
                  <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#6c6a64] dark:text-[#a09d96] leading-relaxed">
                    {text}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Pause info */}
          {isPausing && (
            <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#6c6a64] dark:text-[#a09d96] leading-relaxed text-center py-1">
              The workflow will remain saved. You can reactivate it at any time.
            </p>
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
            onClick={onConfirm}
            disabled={isEmpty && !isPausing}
            className={`flex-1 px-4 py-2.5 rounded-xl text-white font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
              isPausing
                ? 'bg-amber-500 hover:bg-amber-600'
                : 'bg-[#5db872] hover:bg-[#4aa35e]'
            }`}
            style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
          >
            {isPausing
              ? <><Pause className="w-3.5 h-3.5" /> Pause Workflow</>
              : <><Zap className="w-3.5 h-3.5" /> Activate Workflow</>
            }
          </button>
        </div>
      </div>
    </div>
  );
}
