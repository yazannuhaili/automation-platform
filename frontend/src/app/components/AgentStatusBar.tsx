import { Zap, Clock, Globe, Radio, Play, Pause, RotateCcw, Activity, ChevronRight } from 'lucide-react';
import type { TriggerType, WorkflowStatus } from '../types';
import type { AgentRunnerState } from '../hooks/useAgentRunner';

interface AgentStatusBarProps {
  workflowName: string;
  workflowStatus: WorkflowStatus;
  triggerType: TriggerType;
  scheduleLabel: string;       // "every 5 minutes"
  eventName: string;
  runner: AgentRunnerState;
  onActivate: () => void;
  onRunNow: () => void;
  onOpenTrigger: () => void;
}

const TRIGGER_META: Record<TriggerType, {
  icon: React.ElementType; color: string; bg: string; border: string;
}> = {
  manual:    { icon: Zap,      color: '#8e8b82', bg: '#f5f0e8', border: '#e6dfd8' },
  scheduled: { icon: Clock,    color: '#5db8a6', bg: '#edf8f6', border: '#5db8a640' },
  webhook:   { icon: Globe,    color: '#3b6fd4', bg: '#eef3fd', border: '#3b6fd440' },
  event:     { icon: Radio,    color: '#e8a55a', bg: '#fdf5e6', border: '#e8a55a40' },
};

function fmt(d: Date | null): string {
  if (!d) return '—';
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function AgentStatusBar({
  workflowName, workflowStatus, triggerType, scheduleLabel, eventName,
  runner, onActivate, onRunNow, onOpenTrigger,
}: AgentStatusBarProps) {
  const isActive = workflowStatus === 'active';
  const isPaused = workflowStatus === 'paused';
  const meta = TRIGGER_META[triggerType];
  const TIcon = meta.icon;

  return (
    <div
      className={`shrink-0 flex items-center gap-3 px-4 py-2 border-b text-xs transition-all duration-300 ${
        isActive
          ? 'bg-[#edf8f6] dark:bg-[#5db8a6]/10 border-[#5db8a6]/30 dark:border-[#5db8a6]/20'
          : isPaused
          ? 'bg-[#fdf5e6] dark:bg-amber-900/10 border-amber-200 dark:border-amber-700/30'
          : 'bg-[#f5f0e8] dark:bg-[#1f1e1b] border-[#e6dfd8] dark:border-white/[0.07]'
      }`}
    >
      {/* Status dot + label */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className={`w-2 h-2 rounded-full ${
          isActive ? 'bg-[#5db872] animate-pulse' :
          isPaused ? 'bg-amber-400' : 'bg-[#c8bfb2] dark:bg-[#6c6a64]'
        }`} />
        <span
          style={{ fontFamily: 'Inter, sans-serif', fontWeight: 600 }}
          className={isActive ? 'text-[#5db872]' : isPaused ? 'text-amber-500' : 'text-[#a09d96] dark:text-[#6c6a64]'}
        >
          {isActive ? 'AGENT RUNNING' : isPaused ? 'PAUSED' : 'INACTIVE'}
        </span>
      </div>

      <div className="w-px h-4 bg-current opacity-20 shrink-0" />

      {/* Trigger badge */}
      <button
        onClick={onOpenTrigger}
        className="flex items-center gap-1.5 px-2 py-1 rounded-lg border transition-all hover:opacity-80 shrink-0"
        style={{ backgroundColor: meta.bg, borderColor: meta.border, color: meta.color }}
      >
        <TIcon style={{ width: 11, height: 11 }} />
        <span style={{ fontFamily: 'Inter, sans-serif', fontWeight: 500 }}>
          {triggerType === 'scheduled' ? scheduleLabel :
           triggerType === 'event' ? eventName || 'event' :
           triggerType === 'webhook' ? 'webhook' : 'manual'}
        </span>
        <ChevronRight style={{ width: 10, height: 10 }} className="opacity-50" />
      </button>

      {/* Stats */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {runner.runCount > 0 && (
          <div className="flex items-center gap-1 text-[#6c6a64] dark:text-[#a09d96]" style={{ fontFamily: 'Inter, sans-serif' }}>
            <Activity style={{ width: 11, height: 11 }} />
            <span><strong className="text-[#141413] dark:text-[#faf9f5]">{runner.runCount}</strong> {runner.runCount === 1 ? 'run' : 'runs'}</span>
          </div>
        )}

        {runner.lastRunAt && (
          <div className="hidden sm:flex items-center gap-1 text-[#8e8b82] dark:text-[#6c6a64] truncate" style={{ fontFamily: 'Inter, sans-serif' }}>
            <span className="text-[#a09d96] dark:text-[#6c6a64]">last</span>
            <span>{fmt(runner.lastRunAt)}</span>
          </div>
        )}

        {runner.countdown && triggerType === 'scheduled' && (
          <div className="hidden md:flex items-center gap-1 text-[#5db8a6]" style={{ fontFamily: 'Inter, sans-serif' }}>
            <Clock style={{ width: 11, height: 11 }} />
            <span>next {runner.countdown}</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Fire event button */}
        {triggerType === 'event' && isActive && (
          <button
            onClick={() => runner.fireEvent()}
            title={`Fire event: ${eventName || 'workflow.trigger'}`}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#e8a55a]/40 bg-[#fdf5e6] dark:bg-amber-900/20 text-[#e8a55a] hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors font-medium"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            <Radio style={{ width: 11, height: 11 }} />
            Simulate
          </button>
        )}

        {/* Run now */}
        {(triggerType === 'manual' || triggerType === 'webhook') && isActive && (
          <button
            onClick={onRunNow}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#3b6fd4]/30 bg-[#eef3fd] dark:bg-[#3b6fd4]/15 text-[#3b6fd4] hover:bg-[#dde8fb] dark:hover:bg-[#3b6fd4]/25 transition-colors font-medium"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            <Play style={{ width: 11, height: 11 }} className="fill-current" />
            Run now
          </button>
        )}

        {/* Reset stats */}
        {runner.runCount > 0 && (
          <button
            onClick={runner.resetStats}
            title="Reset run counter"
            className="p-1 rounded text-[#a09d96] dark:text-[#6c6a64] hover:text-[#6c6a64] dark:hover:text-[#a09d96] transition-colors"
          >
            <RotateCcw style={{ width: 12, height: 12 }} />
          </button>
        )}

        {/* Activate / Pause */}
        <button
          onClick={onActivate}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-semibold transition-colors ${
            isActive
              ? 'bg-amber-500 hover:bg-amber-600 text-white'
              : 'bg-[#5db872] hover:bg-[#4aa35e] text-white'
          }`}
          style={{ fontFamily: 'Inter, sans-serif' }}
        >
          {isActive
            ? <><Pause style={{ width: 11, height: 11 }} /> Pause</>
            : <><Zap style={{ width: 11, height: 11 }} /> Activate</>
          }
        </button>
      </div>
    </div>
  );
}
