import { useState } from 'react';
import { Play, Save, FolderOpen, Zap, CheckCircle2, XCircle, Loader2, Circle, Square, RotateCcw } from 'lucide-react';
import type { ExecutionStatus } from '../types';

interface HeaderProps {
  workflowName: string;
  onWorkflowNameChange: (name: string) => void;
  executionStatus: ExecutionStatus;
  onSave: () => void;
  onLoad: () => void;
  onRun: () => void;
  onClear: () => void;
  isRunning: boolean;
}

const STATUS_MAP: Record<ExecutionStatus, { label: string; color: string; bg: string; border: string; dot: string }> = {
  idle:    { label: 'Ready',   color: 'text-slate-500', bg: 'bg-slate-50',  border: 'border-slate-200', dot: 'bg-slate-400' },
  pending: { label: 'Pending', color: 'text-amber-600', bg: 'bg-amber-50',  border: 'border-amber-200', dot: 'bg-amber-400' },
  running: { label: 'Running', color: 'text-blue-600',  bg: 'bg-blue-50',   border: 'border-blue-200',  dot: 'bg-blue-500'  },
  success: { label: 'Success', color: 'text-green-600', bg: 'bg-green-50',  border: 'border-green-200', dot: 'bg-green-500' },
  error:   { label: 'Error',   color: 'text-red-600',   bg: 'bg-red-50',    border: 'border-red-200',   dot: 'bg-red-500'   },
};

export function Header({
  workflowName, onWorkflowNameChange, executionStatus,
  onSave, onLoad, onRun, onClear, isRunning,
}: HeaderProps) {
  const [editing, setEditing] = useState(false);
  const [tempName, setTempName] = useState(workflowName);
  const s = STATUS_MAP[executionStatus];

  const commitName = () => {
    onWorkflowNameChange(tempName.trim() || 'Untitled Workflow');
    setEditing(false);
  };

  return (
    <header className="h-14 flex items-center gap-3 px-4 bg-white border-b border-gray-200 shrink-0 z-20">
      {/* Logo */}
      <div className="flex items-center gap-2 shrink-0 mr-1">
        <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center shadow-sm">
          <Zap className="w-4 h-4 text-white fill-white" />
        </div>
        <span style={{ fontSize: 13 }} className="font-semibold text-gray-900 tracking-tight">FlowBuilder</span>
      </div>

      <div className="w-px h-5 bg-gray-200 shrink-0" />

      {/* Workflow name */}
      <div className="flex items-center gap-1 min-w-0 flex-1">
        {editing ? (
          <input
            autoFocus
            className="text-sm font-medium text-gray-900 bg-transparent border-b-2 border-indigo-500 outline-none px-0 min-w-0 max-w-xs"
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
            className="text-sm font-medium text-gray-900 hover:text-indigo-600 transition-colors cursor-text truncate"
          >
            {workflowName}
          </button>
        )}
        <span style={{ fontSize: 11 }} className="text-gray-300 ml-1 hidden sm:inline">— click to rename</span>
      </div>

      {/* Status badge */}
      <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${s.bg} ${s.border} ${s.color} shrink-0`}
           style={{ fontSize: 11 }}>
        <div className={`w-1.5 h-1.5 rounded-full ${s.dot} ${executionStatus === 'running' ? 'animate-pulse' : ''}`} />
        <span className="font-medium">{s.label}</span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={onClear}
          title="Clear canvas"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors"
          style={{ fontSize: 12 }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Clear
        </button>
        <button
          onClick={onLoad}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
          style={{ fontSize: 12 }}
        >
          <FolderOpen className="w-3.5 h-3.5" />
          Load
        </button>
        <button
          onClick={onSave}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
          style={{ fontSize: 12 }}
        >
          <Save className="w-3.5 h-3.5" />
          Save
        </button>
        <button
          onClick={onRun}
          disabled={isRunning}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-medium transition-colors shadow-sm"
          style={{ fontSize: 12 }}
        >
          {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-white" />}
          {isRunning ? 'Running…' : 'Run'}
        </button>
      </div>
    </header>
  );
}
