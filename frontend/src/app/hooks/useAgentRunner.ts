import { useEffect, useRef, useState, useCallback } from 'react';
import type { TriggerType } from '../types';
import type { TriggerConfig } from '../components/TriggerModal';

interface UseAgentRunnerOptions {
  workflowStatus: 'draft' | 'active' | 'paused';
  triggerType: TriggerType;
  triggerConfig: TriggerConfig;
  nodeCount: number;
  onRun: () => void;
  onLog: (msg: string) => void;
}

export interface AgentRunnerState {
  runCount: number;
  lastRunAt: Date | null;
  nextRunAt: Date | null;
  countdown: string;          // "in 4m 32s" or ""
  fireEvent: (name?: string) => void;
  resetStats: () => void;
}

function msToHuman(ms: number): string {
  if (ms <= 0) return 'now';
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${m % 60}m`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

function getIntervalMs(config: TriggerConfig): number {
  const n = config.scheduleInterval ?? 1;
  switch (config.scheduleUnit) {
    case 'hours': return n * 3_600_000;
    case 'days':  return n * 86_400_000;
    default:      return n * 60_000; // minutes
  }
}

export function useAgentRunner({
  workflowStatus,
  triggerType,
  triggerConfig,
  nodeCount,
  onRun,
  onLog,
}: UseAgentRunnerOptions): AgentRunnerState {
  const [runCount, setRunCount] = useState(0);
  const [lastRunAt, setLastRunAt] = useState<Date | null>(null);
  const [nextRunAt, setNextRunAt] = useState<Date | null>(null);
  const [countdown, setCountdown] = useState('');

  const intervalRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const onRunRef     = useRef(onRun);
  const onLogRef     = useRef(onLog);

  onRunRef.current = onRun;
  onLogRef.current = onLog;

  const doRun = useCallback(() => {
    if (nodeCount === 0) return;
    onRunRef.current();
    const now = new Date();
    setLastRunAt(now);
    setRunCount(c => c + 1);
  }, [nodeCount]);

  const resetStats = useCallback(() => {
    setRunCount(0);
    setLastRunAt(null);
    setNextRunAt(null);
    setCountdown('');
  }, []);

  // Countdown ticker (updates every second when there's a next-run time)
  useEffect(() => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    if (!nextRunAt) { setCountdown(''); return; }

    countdownRef.current = setInterval(() => {
      const ms = nextRunAt.getTime() - Date.now();
      setCountdown(ms > 0 ? `in ${msToHuman(ms)}` : 'now');
    }, 1000);

    return () => { if (countdownRef.current) clearInterval(countdownRef.current); };
  }, [nextRunAt]);

  // Main agent runner effect
  useEffect(() => {
    // Always clear previous timer
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    setNextRunAt(null);

    const isActive = workflowStatus === 'active' && nodeCount > 0;
    if (!isActive) return;

    // ── Scheduled ────────────────────────────────────────────────────────────
    if (triggerType === 'scheduled') {
      const ms = getIntervalMs(triggerConfig);
      const label = `${triggerConfig.scheduleInterval ?? 1} ${triggerConfig.scheduleUnit ?? 'minutes'}`;

      // Fire once immediately when activated
      onLogRef.current(`⚡ Agent activated — scheduled every ${label}`);
      doRun();
      setNextRunAt(new Date(Date.now() + ms));

      intervalRef.current = setInterval(() => {
        onLogRef.current(`🔁 Scheduled run — every ${label}`);
        doRun();
        setNextRunAt(new Date(Date.now() + ms));
      }, ms);
    }

    // ── Event ─────────────────────────────────────────────────────────────────
    if (triggerType === 'event') {
      const targetEvent = triggerConfig.eventName || 'workflow.trigger';
      onLogRef.current(`⚡ Agent activated — listening for event: <strong>${targetEvent}</strong>`);

      const handler = (e: Event) => {
        const evt = e as CustomEvent<{ name: string }>;
        const fired = evt.detail?.name ?? targetEvent;
        if (fired === targetEvent || !evt.detail?.name) {
          onLogRef.current(`📡 Event received: <strong>${fired}</strong>`);
          doRun();
        }
      };

      window.addEventListener('flowbuilder:event', handler);
      return () => {
        window.removeEventListener('flowbuilder:event', handler);
      };
    }

    // ── Webhook / Manual ──────────────────────────────────────────────────────
    if (triggerType === 'webhook') {
      onLogRef.current(`⚡ Agent activated — listening on webhook`);
    }
    if (triggerType === 'manual') {
      onLogRef.current(`⚡ Agent activated — use the <strong>Run</strong> button to trigger`);
    }

    return () => {
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflowStatus, triggerType, triggerConfig.scheduleInterval, triggerConfig.scheduleUnit, triggerConfig.eventName, nodeCount]);

  const fireEvent = useCallback((name?: string) => {
    const eventName = name || triggerConfig.eventName || 'workflow.trigger';
    window.dispatchEvent(
      new CustomEvent('flowbuilder:event', { detail: { name: eventName } })
    );
  }, [triggerConfig.eventName]);

  return { runCount, lastRunAt, nextRunAt, countdown, fireEvent, resetStats };
}
