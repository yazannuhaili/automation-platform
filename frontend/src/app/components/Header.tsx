import { useState } from 'react';
import {
  Play, Save, FolderOpen, Zap, Loader2, RotateCcw, Sun, Moon,
  Sparkles, MoreHorizontal, X, Clock, Globe, Radio, Pause,
} from 'lucide-react';
import type { ExecutionStatus, TriggerType, WorkflowStatus } from '../types';
import { useTheme } from '../context/ThemeContext';

interface HeaderProps {
  workflowName: string;
  onWorkflowNameChange: (name: string) => void;
  executionStatus: ExecutionStatus;
  triggerType: TriggerType;
  workflowStatus: WorkflowStatus;
  onSave: () => void;
  onLoad: () => void;
  onRun: () => void;
  onClear: () => void;
  isRunning: boolean;
  onToggleAI: () => void;
  isAIOpen: boolean;
  onActivate: () => void;
  onOpenTrigger: () => void;
}

const EXEC_STATUS_MAP: Record<ExecutionStatus, { label: string; color: string; bg: string; border: string; dot: string }> = {
  idle:    { label: 'Ready',   color: 'text-[#6c6a64] dark:text-[#a09d96]',   bg: 'bg-[#f5f0e8] dark:bg-[#252320]',  border: 'border-[#e6dfd8] dark:border-white/10', dot: 'bg-[#a09d96]' },
  pending: { label: 'Pending', color: 'text-amber-600 dark:text-amber-400',    bg: 'bg-amber-50 dark:bg-amber-900/20', border: 'border-amber-200 dark:border-amber-700/40', dot: 'bg-amber-400' },
  running: { label: 'Running', color: 'text-[#5db8a6] dark:text-[#5db8a6]',   bg: 'bg-teal-50 dark:bg-teal-900/20',  border: 'border-teal-200 dark:border-teal-700/40',  dot: 'bg-[#5db8a6]' },
  success: { label: 'Success', color: 'text-[#5db872] dark:text-[#5db872]',   bg: 'bg-green-50 dark:bg-green-900/20', border: 'border-green-200 dark:border-green-700/40', dot: 'bg-[#5db872]' },
  error:   { label: 'Error',   color: 'text-[#c64545] dark:text-[#c64545]',   bg: 'bg-red-50 dark:bg-red-900/20',    border: 'border-red-200 dark:border-red-700/40',   dot: 'bg-[#c64545]' },
};

const TRIGGER_BADGE: Record<TriggerType, { label: string; color: string; bg: string; border: string; icon: React.ElementType }> = {
  manual:    { label: 'Manual',    color: '#8e8b82', bg: '#f5f0e8', border: '#e6dfd8', icon: Zap },
  scheduled: { label: 'Scheduled', color: '#5db8a6', bg: '#edf8f6', border: '#5db8a640', icon: Clock },
  webhook:   { label: 'Webhook',   color: '#3b6fd4', bg: '#eef3fd', border: '#3b6fd440', icon: Globe },
  event:     { label: 'Event',     color: '#e8a55a', bg: '#fdf5e6', border: '#e8a55a40', icon: Radio },
};

const WORKFLOW_STATUS_MAP: Record<WorkflowStatus, { label: string; color: string; bg: string; border: string; dot: string; pulse: boolean }> = {
  draft:  { label: 'Draft',  color: '#8e8b82', bg: '#f5f0e8', border: '#e6dfd8',   dot: '#c8bfb2', pulse: false },
  active: { label: 'Active', color: '#5db872', bg: '#ecfdf5', border: '#5db87240', dot: '#5db872', pulse: true  },
  paused: { label: 'Paused', color: '#e8a55a', bg: '#fdf5e6', border: '#e8a55a40', dot: '#e8a55a', pulse: false },
};

export function Header({
  workflowName, onWorkflowNameChange, executionStatus, triggerType, workflowStatus,
  onSave, onLoad, onRun, onClear, isRunning, onToggleAI, isAIOpen, onActivate, onOpenTrigger,
}: HeaderProps) {
  const [editing, setEditing] = useState(false);
  const [tempName, setTempName] = useState(workflowName);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isDark, toggle } = useTheme();

  const execS = EXEC_STATUS_MAP[executionStatus];
  const triggerB = TRIGGER_BADGE[triggerType];
  const wfS = WORKFLOW_STATUS_MAP[workflowStatus];
  const TriggerIcon = triggerB.icon;

  const commitName = () => {
    onWorkflowNameChange(tempName.trim() || 'Untitled Workflow');
    setEditing(false);
  };

  return (
    <header className="h-12 md:h-14 flex items-center gap-2 md:gap-2.5 px-3 md:px-4 bg-[#faf9f5] dark:bg-[#181715] border-b border-[#e6dfd8] dark:border-white/[0.07] shrink-0 z-20 transition-colors duration-200 relative">

      {/* Logo mark */}
      <div className="flex items-center gap-2 shrink-0 mr-1">
        <div className="w-7 h-7 rounded-lg bg-[#3b6fd4] flex items-center justify-center shadow-sm">
          <Zap className="w-4 h-4 text-white fill-white" />
        </div>
        <span
          style={{ fontSize: 13, fontFamily: "'Cormorant Garamond', serif", letterSpacing: '-0.01em', fontWeight: 500 }}
          className="text-[#141413] dark:text-[#faf9f5] hidden sm:inline"
        >
          FlowBuilder
        </span>
      </div>

      <div className="w-px h-5 bg-[#e6dfd8] dark:bg-white/[0.07] shrink-0 hidden sm:block" />

      {/* Workflow name */}
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        {editing ? (
          <input
            autoFocus
            className="text-sm font-medium text-[#141413] dark:text-[#faf9f5] bg-transparent border-b-2 border-[#3b6fd4] outline-none px-0 min-w-0 max-w-[140px] md:max-w-[200px]"
            style={{ fontFamily: 'Inter, sans-serif' }}
            value={tempName}
            onChange={e => setTempName(e.target.value)}
            onBlur={commitName}
            onKeyDown={e => {
              if (e.key === 'Enter') commitName();
              if (e.key === 'Escape') { setTempName(workflowName); setEditing(false); }
            }}
          />
        ) : (
          <button
            onClick={() => { setTempName(workflowName); setEditing(true); }}
            className="text-sm font-medium text-[#141413] dark:text-[#faf9f5] hover:text-[#3b6fd4] dark:hover:text-[#3b6fd4] transition-colors cursor-text truncate max-w-[110px] md:max-w-[180px]"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            {workflowName}
          </button>
        )}

        {/* Trigger badge — desktop only */}
        <button
          onClick={onOpenTrigger}
          title="Configure trigger"
          className="hidden md:flex items-center gap-1 px-1.5 py-0.5 rounded-md border transition-all hover:opacity-80 shrink-0"
          style={{
            fontSize: 10,
            fontFamily: 'Inter, sans-serif',
            fontWeight: 500,
            color: triggerB.color,
            backgroundColor: triggerB.bg,
            borderColor: triggerB.border,
          }}
        >
          <TriggerIcon style={{ width: 9, height: 9, color: triggerB.color }} />
          {triggerB.label}
        </button>

        {/* Workflow status badge — desktop only */}
        <div
          className="hidden lg:flex items-center gap-1 px-1.5 py-0.5 rounded-md border shrink-0"
          style={{
            fontSize: 10,
            fontFamily: 'Inter, sans-serif',
            fontWeight: 500,
            color: wfS.color,
            backgroundColor: wfS.bg,
            borderColor: wfS.border,
          }}
        >
          <div
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${wfS.pulse ? 'animate-pulse' : ''}`}
            style={{ backgroundColor: wfS.dot }}
          />
          {wfS.label}
        </div>
      </div>

      {/* Exec status badge */}
      <div
        className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${execS.bg} ${execS.border} ${execS.color} shrink-0`}
        style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', fontWeight: 500 }}
      >
        <div className={`w-1.5 h-1.5 rounded-full ${execS.dot} ${executionStatus === 'running' ? 'animate-pulse' : ''}`} />
        {execS.label}
      </div>

      {/* Desktop action buttons */}
      <div className="hidden md:flex items-center gap-1.5 shrink-0">
        <button
          onClick={toggle}
          title={isDark ? 'Light mode' : 'Dark mode'}
          className="flex items-center justify-center w-8 h-8 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] hover:text-[#141413] dark:hover:text-[#faf9f5] transition-all"
        >
          {isDark ? <Sun className="w-3.5 h-3.5 text-[#e8a55a]" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={onToggleAI}
          title="Build with AI"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all font-medium ${
            isAIOpen
              ? 'bg-[#3b6fd4] border-[#3b6fd4] text-white shadow-sm'
              : 'border-[#e6dfd8] dark:border-[#3b6fd4]/30 text-[#3b6fd4] hover:bg-[#eef3fd] dark:hover:bg-[#3b6fd4]/10'
          }`}
          style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Build with AI
        </button>

        <div className="w-px h-5 bg-[#e6dfd8] dark:bg-white/[0.07] shrink-0 mx-0.5" />

        <button
          onClick={onClear}
          title="Clear canvas"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] hover:text-[#141413] dark:hover:text-[#faf9f5] transition-colors"
          style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear
        </button>

        <button
          onClick={onLoad}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] hover:text-[#141413] dark:hover:text-[#faf9f5] transition-colors"
          style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
        >
          <FolderOpen className="w-3.5 h-3.5" />
          Load
        </button>

        <button
          onClick={onSave}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] hover:text-[#141413] dark:hover:text-[#faf9f5] transition-colors"
          style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
        >
          <Save className="w-3.5 h-3.5" />
          Save
        </button>

        {/* Activate / Pause button */}
        <button
          onClick={onActivate}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors shadow-sm ${
            workflowStatus === 'active'
              ? 'bg-amber-500 hover:bg-amber-600 text-white'
              : 'bg-[#5db872] hover:bg-[#4aa35e] text-white'
          }`}
          style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
        >
          {workflowStatus === 'active'
            ? <><Pause className="w-3.5 h-3.5" /> Pause</>
            : <><Zap className="w-3.5 h-3.5" /> Activate</>
          }
        </button>

        <button
          onClick={onRun}
          disabled={isRunning}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3b6fd4] hover:bg-[#2d56a8] disabled:bg-[#e6dfd8] disabled:text-[#a09d96] text-white font-medium transition-colors shadow-sm"
          style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
        >
          {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-white" />}
          {isRunning ? 'Running…' : 'Run'}
        </button>
      </div>

      {/* Mobile: Run + Overflow menu */}
      <div className="md:hidden flex items-center gap-2 shrink-0">
        <button
          onClick={onRun}
          disabled={isRunning}
          className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#3b6fd4] hover:bg-[#2d56a8] disabled:bg-[#e6dfd8] text-white transition-colors shadow-sm"
        >
          {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
        </button>
        <button
          onClick={() => setMobileMenuOpen(v => !v)}
          className="flex items-center justify-center w-8 h-8 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] transition-colors"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <MoreHorizontal className="w-4 h-4" />}
        </button>
      </div>

      {/* Mobile dropdown */}
      {mobileMenuOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setMobileMenuOpen(false)} />
          <div className="absolute top-full right-0 mt-1 w-56 bg-[#faf9f5] dark:bg-[#252320] border border-[#e6dfd8] dark:border-white/[0.07] rounded-xl shadow-xl z-40 overflow-hidden">
            <div className="p-1">
              {[
                { icon: Sparkles, label: isAIOpen ? 'Close AI Builder' : 'Build with AI', action: () => { onToggleAI(); setMobileMenuOpen(false); }, accent: true },
                {
                  icon: workflowStatus === 'active' ? Pause : Zap,
                  label: workflowStatus === 'active' ? 'Pause Workflow' : 'Activate Workflow',
                  action: () => { onActivate(); setMobileMenuOpen(false); },
                  accent: false,
                  green: workflowStatus !== 'active',
                  amber: workflowStatus === 'active',
                },
                { icon: TriggerIcon, label: `Trigger: ${triggerB.label}`, action: () => { onOpenTrigger(); setMobileMenuOpen(false); }, accent: false },
                { icon: Save,       label: 'Save Workflow',  action: () => { onSave();   setMobileMenuOpen(false); } },
                { icon: FolderOpen, label: 'Load Workflow',  action: () => { onLoad();   setMobileMenuOpen(false); } },
                { icon: RotateCcw,  label: 'Clear Canvas',   action: () => { onClear();  setMobileMenuOpen(false); } },
                { icon: isDark ? Sun : Moon, label: isDark ? 'Light Mode' : 'Dark Mode', action: () => { toggle(); setMobileMenuOpen(false); } },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={idx}
                    onClick={item.action}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors text-left ${
                      (item as any).accent
                        ? 'text-[#3b6fd4] hover:bg-[#eef3fd] dark:hover:bg-[#3b6fd4]/10'
                        : (item as any).green
                        ? 'text-[#5db872] hover:bg-[#ecfdf5] dark:hover:bg-[#5db872]/10'
                        : (item as any).amber
                        ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20'
                        : 'text-[#3d3d3a] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#1f1e1b]'
                    }`}
                    style={{ fontSize: 13, fontFamily: 'Inter, sans-serif' }}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </header>
  );
}
