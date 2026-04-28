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
  system:  { bg: 'bg-[#eef3fd] dark:bg-[#3b6fd4]/10',  border: 'border-[#3b6fd4]/20 dark:border-[#3b6fd4]/20', icon: Zap,           iconColor: 'text-[#3b6fd4]',  textColor: 'text-[#2d56a8] dark:text-[#3b6fd4]' },
  success: { bg: 'bg-green-50 dark:bg-green-900/20',    border: 'border-green-100 dark:border-green-800/50',    icon: CheckCircle2,  iconColor: 'text-[#5db872]',  textColor: 'text-green-700 dark:text-green-300'  },
  error:   { bg: 'bg-red-50 dark:bg-red-900/20',        border: 'border-red-100 dark:border-red-800/50',        icon: XCircle,       iconColor: 'text-[#c64545]',  textColor: 'text-red-700 dark:text-red-300'      },
  warning: { bg: 'bg-amber-50 dark:bg-amber-900/20',    border: 'border-amber-100 dark:border-amber-800/50',    icon: AlertTriangle, iconColor: 'text-[#e8a55a]',  textColor: 'text-amber-700 dark:text-amber-300'  },
  info:    { bg: 'bg-[#faf9f5] dark:bg-[#252320]',      border: 'border-[#e6dfd8] dark:border-white/[0.06]',    icon: Info,          iconColor: 'text-[#a09d96]',  textColor: 'text-[#3d3d3a] dark:text-[#a09d96]'  },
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
    <div className="flex flex-col bg-[#faf9f5] dark:bg-[#181715] border-t border-[#e6dfd8] dark:border-white/[0.07] shrink-0 transition-colors duration-200" style={{ height }}>
      {/* Resize handle */}
      <div
        className="flex items-center justify-center h-3 cursor-row-resize hover:bg-[#efe9de] dark:hover:bg-[#252320] transition-colors group border-b border-[#e6dfd8] dark:border-white/[0.07]"
        onMouseDown={onResizeStart}
      >
        <GripHorizontal className="w-4 h-3 text-[#c8bfb2] dark:text-[#6c6a64] group-hover:text-[#a09d96] dark:group-hover:text-[#a09d96] transition-colors" />
      </div>

      {/* Panel header */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-[#e6dfd8] dark:border-white/[0.07] shrink-0">
        <Terminal className="w-3.5 h-3.5 text-[#a09d96] dark:text-[#6c6a64]" />
        <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', letterSpacing: '0.1em' }} className="font-semibold text-[#6c6a64] dark:text-[#a09d96] uppercase flex-1">
          Output
        </span>
        <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }} className="text-[#a09d96] dark:text-[#6c6a64] tabular-nums">
          {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
        </span>
        <button
          onClick={onClear}
          className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[#a09d96] dark:text-[#6c6a64] hover:text-[#6c6a64] dark:hover:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] transition-colors"
          style={{ fontSize: 11, fontFamily: 'Inter, sans-serif' }}
        >
          <Trash2 className="w-3 h-3" />
          Clear
        </button>
      </div>

      {/* Log entries */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-3 py-2 space-y-1"
        style={{ scrollBehavior: 'smooth', fontFamily: "'JetBrains Mono', monospace" }}
      >
        {logs.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#c8bfb2] dark:text-[#6c6a64] italic">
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
                    <span style={{ fontSize: 10 }} className="text-[#a09d96] dark:text-[#6c6a64] tabular-nums shrink-0">
                      {formatTime(entry.timestamp)}
                    </span>
                    {entry.nodeName && (
                      <span
                        style={{ fontSize: 10, fontFamily: 'Inter, sans-serif' }}
                        className="px-1.5 py-0.5 rounded bg-[#faf9f5] dark:bg-[#252320] border border-[#e6dfd8] dark:border-white/[0.07] text-[#6c6a64] dark:text-[#a09d96] font-medium shrink-0"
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