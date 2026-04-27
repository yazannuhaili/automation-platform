import { useEffect, useRef } from 'react';
import { Terminal, Trash2, GripHorizontal, CheckCircle2, XCircle, Info, AlertTriangle, Zap } from 'lucide-react';
import type { LogEntry, LogLevel } from '../types';

interface OutputPanelProps {
  logs: LogEntry[];
  height: number;
  onClear: () => void;
  onResizeStart: (e: React.MouseEvent) => void;
}

const LEVEL_STYLE: Record<LogLevel, { bg: string; border: string; icon: React.ElementType; iconColor: string; textColor: string }> = {
  system:  { bg: 'bg-indigo-50',  border: 'border-indigo-100', icon: Zap,           iconColor: 'text-indigo-400', textColor: 'text-indigo-700' },
  success: { bg: 'bg-green-50',   border: 'border-green-100',  icon: CheckCircle2,  iconColor: 'text-green-500',  textColor: 'text-green-700'  },
  error:   { bg: 'bg-red-50',     border: 'border-red-100',    icon: XCircle,       iconColor: 'text-red-500',    textColor: 'text-red-700'    },
  warning: { bg: 'bg-amber-50',   border: 'border-amber-100',  icon: AlertTriangle, iconColor: 'text-amber-500',  textColor: 'text-amber-700'  },
  info:    { bg: 'bg-white',      border: 'border-gray-100',   icon: Info,          iconColor: 'text-gray-400',   textColor: 'text-gray-700'   },
};

function formatTime(d: Date): string {
  return d.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
    '.' + String(d.getMilliseconds()).padStart(3, '0');
}

export function OutputPanel({ logs, height, onClear, onResizeStart }: OutputPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="flex flex-col bg-white border-t border-gray-200 shrink-0" style={{ height }}>
      {/* Resize handle */}
      <div
        className="flex items-center justify-center h-3 cursor-row-resize hover:bg-gray-100 transition-colors group border-b border-gray-100"
        onMouseDown={onResizeStart}
      >
        <GripHorizontal className="w-4 h-3 text-gray-300 group-hover:text-gray-400 transition-colors" />
      </div>

      {/* Panel header */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-100 shrink-0">
        <Terminal className="w-3.5 h-3.5 text-slate-400" />
        <span style={{ fontSize: 11 }} className="font-semibold text-slate-500 uppercase tracking-widest flex-1">
          Output
        </span>
        <span style={{ fontSize: 11 }} className="text-gray-400 tabular-nums">
          {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
        </span>
        <button
          onClick={onClear}
          className="flex items-center gap-1.5 px-2 py-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          style={{ fontSize: 11 }}
        >
          <Trash2 className="w-3 h-3" />
          Clear
        </button>
      </div>

      {/* Log entries */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-3 py-2 space-y-1 font-mono"
        style={{ scrollBehavior: 'smooth' }}
      >
        {logs.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p style={{ fontSize: 12 }} className="text-gray-300 italic">
              No output yet — run the workflow to see results
            </p>
          </div>
        ) : (
          logs.map(entry => {
            const s = LEVEL_STYLE[entry.level];
            const Icon = s.icon;
            return (
              <div
                key={entry.id}
                className={`flex items-start gap-2.5 px-3 py-2 rounded-lg border ${s.bg} ${s.border}`}
              >
                <Icon className={`w-3.5 h-3.5 ${s.iconColor} shrink-0 mt-0.5`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span style={{ fontSize: 10 }} className="text-gray-400 tabular-nums shrink-0">
                      {formatTime(entry.timestamp)}
                    </span>
                    {entry.nodeName && (
                      <span
                        style={{ fontSize: 10 }}
                        className="px-1.5 py-0.5 rounded bg-white border border-gray-200 text-gray-500 font-sans font-medium shrink-0"
                      >
                        {entry.nodeName}
                      </span>
                    )}
                  </div>
                  <div
                    style={{ fontSize: 12 }}
                    className={`${s.textColor} break-words leading-relaxed`}
                    dangerouslySetInnerHTML={{ __html: entry.message }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
