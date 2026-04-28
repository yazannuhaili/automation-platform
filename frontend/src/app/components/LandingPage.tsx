import { useState, useEffect } from 'react';
import {
  Zap, ArrowRight, GitBranch, Globe, Calculator, Clock,
  Wand2, Database, Bug, Bell, Layers, MousePointerClick,
  Sparkles, Play, ChevronRight, CheckCircle2, Sun, Moon,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface LandingPageProps {
  onEnterPlatform: () => void;
}

const FEATURES = [
  {
    icon: MousePointerClick,
    title: 'Drag-and-Drop Canvas',
    description: 'Place and connect nodes on an infinite canvas with instant visual feedback. No code, no config files — just flow.',
    color: '#3b6fd4',
    bg: '#eef3fd',
  },
  {
    icon: Layers,
    title: '12 Built-in Node Types',
    description: 'From API requests and conditionals to math, text transforms, and alerts — everything you need is already included.',
    color: '#5db8a6',
    bg: '#edf8f6',
  },
  {
    icon: Sparkles,
    title: 'AI Workflow Generation',
    description: 'Describe your automation in plain language. The AI generates a complete, connected workflow ready to run instantly.',
    color: '#e8a55a',
    bg: '#fdf5e6',
  },
  {
    icon: Play,
    title: 'Live Execution Engine',
    description: 'Run your workflow and watch each node animate in real-time. A structured output log captures every step.',
    color: '#5db872',
    bg: '#edf8ef',
  },
  {
    icon: GitBranch,
    title: 'Branching Logic',
    description: 'Condition nodes split your flow into true/false paths. Build complex multi-branch automations with ease.',
    color: '#a855f7',
    bg: '#f5f0ff',
  },
  {
    icon: Database,
    title: 'Persistent Workflows',
    description: 'Save any number of workflows to your browser. Load them back instantly — your work is always right there.',
    color: '#ec4899',
    bg: '#fdf0f7',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Add Nodes',
    description: 'Drag any of the 12 node types from the sidebar onto the canvas to begin composing your workflow.',
  },
  {
    number: '02',
    title: 'Connect & Configure',
    description: 'Draw connections between output and input ports. Click any node to configure its settings in the properties panel.',
  },
  {
    number: '03',
    title: 'Run & Observe',
    description: 'Hit Run. Watch each node execute live with animated status rings. Read detailed logs in the output panel below.',
  },
];

const NODE_TYPES = [
  { icon: Zap,        label: 'Log',        color: '#6366f1', bg: '#eef2ff' },
  { icon: Globe,      label: 'API Request', color: '#3b6fd4', bg: '#eef3fd' },
  { icon: GitBranch,  label: 'Condition',  color: '#f97316', bg: '#fff7ed' },
  { icon: Calculator, label: 'Math',       color: '#ef4444', bg: '#fef2f2' },
  { icon: Wand2,      label: 'Transform',  color: '#10b981', bg: '#ecfdf5' },
  { icon: Clock,      label: 'Wait',       color: '#8b5cf6', bg: '#f5f3ff' },
  { icon: Database,   label: 'Variable',   color: '#0ea5e9', bg: '#f0f9ff' },
  { icon: Bug,        label: 'Debug',      color: '#64748b', bg: '#f8fafc' },
  { icon: Bell,       label: 'Alert',      color: '#f59e0b', bg: '#fffbeb' },
];

// Fake canvas preview — mini node diagram drawn with divs
function CanvasPreview() {
  const fakeNodes = [
    { x: 24,  y: 60,  label: 'API Request', color: '#3b6fd4', bg: '#1e3a6e', accent: '#3b6fd4' },
    { x: 220, y: 20,  label: 'Condition',   color: '#f97316', bg: '#3d2010', accent: '#f97316' },
    { x: 220, y: 100, label: 'Transform',   color: '#10b981', bg: '#0d2e20', accent: '#10b981' },
    { x: 416, y: 20,  label: 'Log Output',  color: '#6366f1', bg: '#1e1e42', accent: '#6366f1' },
    { x: 416, y: 100, label: 'Wait',        color: '#8b5cf6', bg: '#1e1234', accent: '#8b5cf6' },
  ];

  const connections = [
    { x1: 192, y1: 80,  x2: 220, y2: 40  },
    { x1: 192, y1: 80,  x2: 220, y2: 120 },
    { x1: 388, y1: 40,  x2: 416, y2: 40  },
    { x1: 388, y1: 120, x2: 416, y2: 120 },
  ];

  return (
    <div className="relative w-full" style={{ height: 180 }}>
      <svg className="absolute inset-0 w-full h-full" style={{ pointerEvents: 'none' }}>
        {connections.map((c, i) => {
          const dx = Math.abs(c.x2 - c.x1) * 0.5;
          return (
            <path
              key={i}
              d={`M ${c.x1} ${c.y1} C ${c.x1 + dx} ${c.y1}, ${c.x2 - dx} ${c.y2}, ${c.x2} ${c.y2}`}
              fill="none"
              stroke="rgba(59,111,212,0.35)"
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      {fakeNodes.map((n, i) => (
        <div
          key={i}
          className="absolute rounded-xl border flex items-center gap-2 px-3 py-2"
          style={{
            left: n.x, top: n.y,
            width: 164,
            backgroundColor: n.bg,
            borderColor: `${n.accent}40`,
          }}
        >
          <div
            className="w-5 h-5 rounded-md flex items-center justify-center shrink-0"
            style={{ backgroundColor: `${n.accent}25` }}
          >
            <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: n.accent }} />
          </div>
          <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', color: '#a09d96' }} className="font-medium truncate">
            {n.label}
          </span>
          <div className="ml-auto w-1.5 h-1.5 rounded-full" style={{ backgroundColor: n.color }} />
        </div>
      ))}
    </div>
  );
}

export function LandingPage({ onEnterPlatform }: LandingPageProps) {
  const { isDark, toggle } = useTheme();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-[#faf9f5] dark:bg-[#181715] transition-colors duration-200">

      {/* ── Nav ─────────────────────────────────────────────────────────────── */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 h-16 flex items-center px-6 lg:px-12 transition-all duration-200 ${
          scrolled
            ? 'bg-[#faf9f5]/95 dark:bg-[#181715]/95 backdrop-blur-md border-b border-[#e6dfd8] dark:border-white/[0.07] shadow-sm'
            : 'bg-transparent'
        }`}
      >
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#3b6fd4] flex items-center justify-center shadow-sm">
            <Zap className="w-4 h-4 text-white fill-white" />
          </div>
          <span
            className="text-[#141413] dark:text-[#faf9f5]"
            style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 20, fontWeight: 500, letterSpacing: '-0.01em' }}
          >
            FlowBuilder
          </span>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-3">
          <button
            onClick={toggle}
            className="flex items-center justify-center w-8 h-8 rounded-lg text-[#6c6a64] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4 text-[#e8a55a]" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={onEnterPlatform}
            className="text-sm font-medium text-[#6c6a64] dark:text-[#a09d96] hover:text-[#141413] dark:hover:text-[#faf9f5] transition-colors px-2"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            Sign in
          </button>
          <button
            onClick={onEnterPlatform}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3b6fd4] hover:bg-[#2d56a8] text-white text-sm font-medium transition-colors shadow-sm"
            style={{ fontFamily: 'Inter, sans-serif' }}
          >
            Try free
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────────────────────── */}
      <section className="pt-36 pb-24 px-6 lg:px-12 max-w-[1200px] mx-auto">
        <div className="flex flex-col lg:flex-row gap-16 items-center">
          {/* Left: copy */}
          <div className="flex-1 min-w-0">
            <div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#3b6fd4]/25 bg-[#eef3fd] dark:bg-[#3b6fd4]/10 dark:border-[#3b6fd4]/20 mb-6"
              style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-[#3b6fd4] animate-pulse" />
              <span className="text-[#3b6fd4] font-medium uppercase tracking-wider" style={{ letterSpacing: '0.08em' }}>
                Visual automation, no code required
              </span>
            </div>

            <h1
              className="text-[#141413] dark:text-[#faf9f5] mb-6 leading-[1.05]"
              style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontSize: 'clamp(42px, 6vw, 72px)',
                fontWeight: 400,
                letterSpacing: '-0.025em',
              }}
            >
              Build automations
              <br />
              <span className="text-[#3b6fd4]">without writing code.</span>
            </h1>

            <p
              className="text-[#6c6a64] dark:text-[#a09d96] mb-10 max-w-[480px] leading-relaxed"
              style={{ fontFamily: 'Inter, sans-serif', fontSize: 17, fontWeight: 400 }}
            >
              FlowBuilder is a drag-and-drop workflow engine. Connect nodes on an infinite canvas,
              run logic visually, and automate anything — all directly in your browser.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={onEnterPlatform}
                className="flex items-center gap-2 px-6 py-3 rounded-lg bg-[#3b6fd4] hover:bg-[#2d56a8] text-white font-medium transition-colors shadow-sm"
                style={{ fontFamily: 'Inter, sans-serif', fontSize: 15 }}
              >
                <Play className="w-4 h-4 fill-white" />
                Start building — it's free
              </button>
              <button
                onClick={onEnterPlatform}
                className="flex items-center gap-1.5 px-6 py-3 rounded-lg border border-[#e6dfd8] dark:border-white/[0.1] text-[#3d3d3a] dark:text-[#a09d96] hover:bg-[#efe9de] dark:hover:bg-[#252320] font-medium transition-colors"
                style={{ fontFamily: 'Inter, sans-serif', fontSize: 15 }}
              >
                See a demo
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Stats row */}
            <div className="flex flex-wrap gap-6 mt-10 pt-10 border-t border-[#e6dfd8] dark:border-white/[0.07]">
              {[
                { value: '12', label: 'node types' },
                { value: '5',  label: 'categories' },
                { value: '∞',  label: 'canvas size' },
              ].map(s => (
                <div key={s.label}>
                  <div
                    className="text-[#141413] dark:text-[#faf9f5]"
                    style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 32, fontWeight: 500, letterSpacing: '-0.02em', lineHeight: 1 }}
                  >
                    {s.value}
                  </div>
                  <div
                    className="text-[#8e8b82] dark:text-[#6c6a64] mt-0.5"
                    style={{ fontFamily: 'Inter, sans-serif', fontSize: 13 }}
                  >
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: canvas mockup card */}
          <div className="flex-1 min-w-0 w-full max-w-[560px]">
            <div
              className="rounded-2xl border border-white/[0.06] overflow-hidden shadow-2xl"
              style={{ backgroundColor: '#181715' }}
            >
              {/* Window chrome */}
              <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06]" style={{ backgroundColor: '#1f1e1b' }}>
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-[#c64545]/70" />
                  <div className="w-3 h-3 rounded-full bg-[#e8a55a]/70" />
                  <div className="w-3 h-3 rounded-full bg-[#5db872]/70" />
                </div>
                <div
                  className="flex-1 mx-4 px-3 py-1 rounded-md text-center"
                  style={{ backgroundColor: '#252320', fontSize: 11, fontFamily: 'Inter, sans-serif', color: '#6c6a64' }}
                >
                  FlowBuilder — My Workflow
                </div>
                <div className="flex gap-2">
                  <div className="w-16 h-5 rounded-md" style={{ backgroundColor: '#252320' }} />
                  <div className="w-12 h-5 rounded-md" style={{ backgroundColor: '#3b6fd4' }} />
                </div>
              </div>

              {/* Canvas area */}
              <div className="p-6" style={{
                backgroundImage: 'radial-gradient(circle, #252320 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}>
                <CanvasPreview />
              </div>

              {/* Output panel strip */}
              <div className="border-t border-white/[0.06] px-4 py-3" style={{ backgroundColor: '#1f1e1b' }}>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full bg-[#5db872]" />
                  <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', color: '#a09d96' }}>Execution complete — 5 nodes</span>
                </div>
                <div className="space-y-1">
                  {[
                    { label: 'API Request', value: '200 OK · 142ms', color: '#3b6fd4' },
                    { label: 'Condition',   value: 'true branch →',  color: '#f97316' },
                    { label: 'Log Output',  value: '"Hello, World!"', color: '#6366f1' },
                  ].map(row => (
                    <div key={row.label} className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: row.color }} />
                      <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace", color: '#6c6a64' }}>{row.label}</span>
                      <span style={{ fontSize: 10, fontFamily: "'JetBrains Mono', monospace", color: '#a09d96' }} className="ml-auto">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Node type gallery ────────────────────────────────────────────────── */}
      <section className="py-6 border-y border-[#e6dfd8] dark:border-white/[0.07] bg-[#f5f0e8] dark:bg-[#1f1e1b] overflow-x-auto">
        <div className="flex items-center gap-3 px-6 lg:px-12 min-w-max mx-auto">
          <span style={{ fontSize: 11, fontFamily: 'Inter, sans-serif', letterSpacing: '0.1em' }} className="text-[#a09d96] uppercase font-semibold shrink-0 mr-2">
            Available nodes
          </span>
          {NODE_TYPES.map(n => {
            const Icon = n.icon;
            return (
              <div
                key={n.label}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#e6dfd8] dark:border-white/[0.07] bg-[#faf9f5] dark:bg-[#252320] shrink-0"
              >
                <div
                  className="w-5 h-5 rounded-md flex items-center justify-center"
                  style={{ backgroundColor: n.bg }}
                >
                  <Icon className="w-3 h-3" style={{ color: n.color }} />
                </div>
                <span style={{ fontSize: 12, fontFamily: 'Inter, sans-serif' }} className="text-[#3d3d3a] dark:text-[#a09d96] font-medium">{n.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────────────────────── */}
      <section className="py-24 px-6 lg:px-12 max-w-[1200px] mx-auto">
        <div className="text-center mb-16">
          <span
            className="text-[#3b6fd4] uppercase font-semibold block mb-3"
            style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, letterSpacing: '0.12em' }}
          >
            Everything you need
          </span>
          <h2
            className="text-[#141413] dark:text-[#faf9f5]"
            style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(32px, 4vw, 48px)', fontWeight: 400, letterSpacing: '-0.02em' }}
          >
            Visual-first, logic-complete.
          </h2>
          <p
            className="text-[#6c6a64] dark:text-[#a09d96] mt-4 max-w-[520px] mx-auto leading-relaxed"
            style={{ fontFamily: 'Inter, sans-serif', fontSize: 16 }}
          >
            Every component you need to build sophisticated automations is already built-in and ready to connect.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(f => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-8 rounded-xl border border-[#e6dfd8] dark:border-white/[0.07] bg-[#efe9de] dark:bg-[#252320] transition-all hover:shadow-md hover:-translate-y-0.5"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-5"
                  style={{ backgroundColor: f.bg }}
                >
                  <Icon className="w-5 h-5" style={{ color: f.color }} />
                </div>
                <h3
                  className="text-[#141413] dark:text-[#faf9f5] mb-2"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: 16, fontWeight: 600, letterSpacing: 0 }}
                >
                  {f.title}
                </h3>
                <p
                  className="text-[#6c6a64] dark:text-[#a09d96] leading-relaxed"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: 14 }}
                >
                  {f.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────────────────────── */}
      <section className="py-24 px-6 lg:px-12 bg-[#f5f0e8] dark:bg-[#1f1e1b]">
        <div className="max-w-[1200px] mx-auto">
          <div className="text-center mb-16">
            <span
              className="text-[#3b6fd4] uppercase font-semibold block mb-3"
              style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, letterSpacing: '0.12em' }}
            >
              How it works
            </span>
            <h2
              className="text-[#141413] dark:text-[#faf9f5]"
              style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(32px, 4vw, 48px)', fontWeight: 400, letterSpacing: '-0.02em' }}
            >
              Three steps to your first automation.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Connecting line (desktop only) */}
            <div className="hidden md:block absolute top-10 left-[calc(16.67%+24px)] right-[calc(16.67%+24px)] h-px bg-[#e6dfd8] dark:bg-white/[0.07]" />

            {STEPS.map((step, i) => (
              <div key={step.number} className="relative flex flex-col items-center text-center">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-6 relative z-10"
                  style={{
                    backgroundColor: i === 0 ? '#3b6fd4' : '#faf9f5',
                    border: i !== 0 ? '2px solid #e6dfd8' : undefined,
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Cormorant Garamond', serif",
                      fontSize: 20,
                      fontWeight: 500,
                      color: i === 0 ? '#fff' : '#3b6fd4',
                    }}
                  >
                    {step.number}
                  </span>
                </div>
                <h3
                  className="text-[#141413] dark:text-[#faf9f5] mb-3"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: 18, fontWeight: 600 }}
                >
                  {step.title}
                </h3>
                <p
                  className="text-[#6c6a64] dark:text-[#a09d96] leading-relaxed"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: 14, maxWidth: 280 }}
                >
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── AI section ──────────────────────────────────────────────────────── */}
      <section className="py-24 px-6 lg:px-12 max-w-[1200px] mx-auto">
        <div className="rounded-2xl overflow-hidden border border-[#e6dfd8] dark:border-white/[0.07]">
          <div className="grid grid-cols-1 lg:grid-cols-2">
            {/* Left: dark mockup */}
            <div className="p-10 flex flex-col justify-between" style={{ backgroundColor: '#181715' }}>
              <div>
                <div
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6"
                  style={{ backgroundColor: '#3b6fd4', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
                >
                  <Sparkles className="w-3 h-3 text-white" />
                  <span className="text-white font-medium uppercase tracking-wider" style={{ letterSpacing: '0.08em' }}>AI-Powered</span>
                </div>
                <h2
                  className="text-[#faf9f5] mb-4"
                  style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 36, fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.15 }}
                >
                  Describe it.<br />We'll build it.
                </h2>
                <p
                  className="text-[#a09d96] leading-relaxed mb-8"
                  style={{ fontFamily: 'Inter, sans-serif', fontSize: 15 }}
                >
                  Type what you want to automate in plain English. The AI generates a complete, connected workflow — nodes, links, and configurations — ready to run in seconds.
                </p>
              </div>

              {/* Fake chat UI */}
              <div className="rounded-xl border border-white/[0.07] overflow-hidden" style={{ backgroundColor: '#1f1e1b' }}>
                <div className="px-4 py-3 border-b border-white/[0.07] flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-[#3b6fd4] flex items-center justify-center">
                    <Sparkles className="w-3 h-3 text-white" />
                  </div>
                  <span style={{ fontSize: 12, fontFamily: 'Inter, sans-serif', color: '#a09d96' }}>AI Workflow Builder</span>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex justify-end">
                    <div className="px-3 py-2 rounded-xl rounded-tr-sm text-white max-w-[80%]" style={{ backgroundColor: '#3b6fd4', fontSize: 12, fontFamily: 'Inter, sans-serif' }}>
                      Fetch data from an API, check if the status is "active", then log the result
                    </div>
                  </div>
                  <div className="flex gap-2 items-start">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5" style={{ backgroundColor: '#252320' }}>
                      <Sparkles className="w-3 h-3 text-[#3b6fd4]" />
                    </div>
                    <div className="px-3 py-2 rounded-xl rounded-tl-sm max-w-[80%]" style={{ backgroundColor: '#252320', fontSize: 12, fontFamily: 'Inter, sans-serif', color: '#a09d96' }}>
                      Generated a 3-node workflow: API Request → Condition → Log Output. Ready to apply to your canvas.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: checklist */}
            <div className="p-10 bg-[#faf9f5] dark:bg-[#252320] flex flex-col justify-center">
              <h3
                className="text-[#141413] dark:text-[#faf9f5] mb-8"
                style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 28, fontWeight: 400, letterSpacing: '-0.015em' }}
              >
                What the AI can build for you
              </h3>
              <div className="space-y-4">
                {[
                  'Multi-step data pipelines with branching logic',
                  'API integrations with error handling flows',
                  'Variable-driven conditional automations',
                  'Text transformation and merge pipelines',
                  'Timed, sequential execution chains',
                  'Debug flows with labeled inspection points',
                ].map(item => (
                  <div key={item} className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-[#3b6fd4] shrink-0 mt-0.5" />
                    <span
                      className="text-[#3d3d3a] dark:text-[#a09d96]"
                      style={{ fontFamily: 'Inter, sans-serif', fontSize: 14 }}
                    >
                      {item}
                    </span>
                  </div>
                ))}
              </div>
              <button
                onClick={onEnterPlatform}
                className="mt-10 flex items-center gap-2 px-5 py-3 rounded-lg bg-[#3b6fd4] hover:bg-[#2d56a8] text-white font-medium transition-colors w-fit shadow-sm"
                style={{ fontFamily: 'Inter, sans-serif', fontSize: 14 }}
              >
                <Sparkles className="w-4 h-4" />
                Try the AI Builder
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA Band ────────────────────────────────────────────────────────── */}
      <section className="py-6 px-6 lg:px-12">
        <div className="max-w-[1200px] mx-auto">
          <div
            className="rounded-2xl px-12 py-20 text-center"
            style={{ backgroundColor: '#3b6fd4' }}
          >
            <h2
              className="text-white mb-4"
              style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 'clamp(32px, 4vw, 52px)', fontWeight: 400, letterSpacing: '-0.02em' }}
            >
              Your first workflow takes under a minute.
            </h2>
            <p
              className="mb-10 max-w-[480px] mx-auto leading-relaxed"
              style={{ fontFamily: 'Inter, sans-serif', fontSize: 16, color: 'rgba(255,255,255,0.75)' }}
            >
              No sign-up, no installs. Open FlowBuilder and start connecting nodes immediately.
            </p>
            <button
              onClick={onEnterPlatform}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-lg bg-[#faf9f5] hover:bg-white text-[#3b6fd4] font-semibold transition-colors shadow-sm"
              style={{ fontFamily: 'Inter, sans-serif', fontSize: 15 }}
            >
              <Play className="w-4 h-4 fill-[#3b6fd4]" />
              Open FlowBuilder
            </button>
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <footer className="mt-6 py-12 px-6 lg:px-12" style={{ backgroundColor: '#181715' }}>
        <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#3b6fd4] flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-white fill-white" />
            </div>
            <span
              style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 18, fontWeight: 500, letterSpacing: '-0.01em', color: '#faf9f5' }}
            >
              FlowBuilder
            </span>
          </div>

          <div className="flex flex-wrap gap-6 justify-center">
            {['Platform', 'Features', 'Node Types', 'AI Builder'].map(link => (
              <button
                key={link}
                onClick={onEnterPlatform}
                className="transition-colors"
                style={{ fontFamily: 'Inter, sans-serif', fontSize: 13, color: '#6c6a64' }}
              >
                {link}
              </button>
            ))}
          </div>

          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#6c6a64' }}>
            © 2026 FlowBuilder. Built with ♥
          </p>
        </div>
      </footer>
    </div>
  );
}
