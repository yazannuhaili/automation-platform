/**
 * AI Assistant engine.
 *
 * A self-contained, deterministic assistant that:
 *   1. Routes a user message to one of: chat, build, edit, debug, trigger.
 *   2. Generates a structured workflow from natural-language descriptions.
 *   3. Answers questions about the platform, nodes, and workflows.
 *
 * Returns: {
 *   mode: 'chat' | 'build' | 'edit' | 'debug' | 'trigger',
 *   reply: string (markdown/plain),
 *   workflow?: { nodes, connections } | null,
 *   trigger?: { type, config } | null,
 *   suggestions?: string[],
 * }
 */

// ─── Knowledge base: node descriptions used by both build + chat modes ─────

const NODE_KNOWLEDGE = {
  log:            { label: 'Log',            blurb: 'Print plain text to the output panel.' },
  color:          { label: 'Color Print',    blurb: 'Print text in a chosen color.' },
  debug:          { label: 'Debug',          blurb: 'Inspect the value flowing through a connection.' },
  alert:          { label: 'Alert',          blurb: 'Send a notification with info/success/warning/error styling.' },
  wait:           { label: 'Wait / Delay',   blurb: 'Pause execution for a duration.' },
  condition:      { label: 'Condition',      blurb: 'Branch the flow based on a comparison (==, !=, >, <, contains…).' },
  'set-variable': { label: 'Set Variable',   blurb: 'Store a value in a named variable.' },
  'get-variable': { label: 'Get Variable',   blurb: 'Read a value from a named variable.' },
  math:           { label: 'Math',           blurb: 'Add, subtract, multiply, divide, round numbers.' },
  merge:          { label: 'Merge',          blurb: 'Combine two inputs into one string with a separator.' },
  transform:      { label: 'Transform Text', blurb: 'uppercase, lowercase, trim, reverse, replace, append, prepend.' },
  'api-request':  { label: 'API Request',    blurb: 'Call a URL with GET/POST/PUT/PATCH/DELETE.' },
};

const TRIGGER_TYPES = ['manual', 'schedule', 'webhook', 'event', 'form', 'database', 'file-upload'];

// ─── Small helpers ─────────────────────────────────────────────────────────

let _seq = 1;
const uid = (prefix) => `${prefix}_${Date.now()}_${_seq++}`;

const pick = (s, ...keywords) => keywords.some(k => s.includes(k));

const colorMap = {
  red: '#ef4444', orange: '#f97316', amber: '#f59e0b', yellow: '#eab308',
  lime: '#84cc16', green: '#22c55e', emerald: '#10b981', teal: '#14b8a6',
  cyan: '#06b6d4', sky: '#0ea5e9', blue: '#3b82f6', indigo: '#6366f1',
  violet: '#8b5cf6', purple: '#a855f7', pink: '#ec4899', rose: '#f43f5e',
  black: '#0f172a', white: '#ffffff', gray: '#64748b', grey: '#64748b',
};

function findColor(text) {
  const m = text.match(/#([0-9a-f]{3}|[0-9a-f]{6})/i);
  if (m) return m[0];
  for (const [name, hex] of Object.entries(colorMap)) {
    if (text.includes(name)) return hex;
  }
  return null;
}

function findDuration(text) {
  // "wait 3 seconds", "delay 500ms", "pause for 2 minutes"
  const m = text.match(/(\d+(?:\.\d+)?)\s*(ms|millisecond|s|sec|second|m|min|minute|h|hour)/i);
  if (!m) return null;
  const value = parseFloat(m[1]);
  const u = m[2].toLowerCase();
  if (u.startsWith('ms') || u.startsWith('milli')) return { duration: value, timeUnit: 'ms' };
  if (u.startsWith('h')) return { duration: value, timeUnit: 'h' };
  if (u.startsWith('m') && !u.startsWith('ms')) return { duration: value, timeUnit: 'm' };
  return { duration: value, timeUnit: 's' };
}

function findQuotedString(text) {
  // Captures content in quotes (single, double, or curly)
  const m = text.match(/["“']([^"”']{1,160})["”']/);
  return m ? m[1] : null;
}

function findUrl(text) {
  const m = text.match(/https?:\/\/[^\s"'<>]+/i);
  return m ? m[0] : null;
}

function findHttpMethod(text) {
  const m = text.match(/\b(GET|POST|PUT|PATCH|DELETE)\b/i);
  return m ? m[1].toUpperCase() : 'GET';
}

function findAlertType(text) {
  if (pick(text, 'error', 'failure', 'fail', 'wrong')) return 'error';
  if (pick(text, 'success', 'done', 'completed', 'finished', 'ok')) return 'success';
  if (pick(text, 'warning', 'warn', 'caution')) return 'warning';
  return 'info';
}

function findTransformOp(text) {
  if (pick(text, 'uppercase', 'upper case', 'capital')) return 'uppercase';
  if (pick(text, 'lowercase', 'lower case')) return 'lowercase';
  if (pick(text, 'reverse')) return 'reverse';
  if (pick(text, 'trim', 'whitespace')) return 'trim';
  if (pick(text, 'replace')) return 'replace';
  if (pick(text, 'append', 'add to end')) return 'append';
  if (pick(text, 'prepend', 'add to start', 'add to beginning')) return 'prepend';
  return null;
}

function findMathOp(text) {
  if (pick(text, ' add ', 'plus', '+', 'sum', 'increase')) return 'add';
  if (pick(text, 'subtract', 'minus', 'decrease')) return 'subtract';
  if (pick(text, 'multiply', 'times', 'product')) return 'multiply';
  if (pick(text, 'divide', 'divided', 'division')) return 'divide';
  if (pick(text, 'modulo', 'remainder', '%')) return 'modulo';
  if (pick(text, 'power', 'exponent', '^')) return 'power';
  if (pick(text, 'round')) return 'round';
  if (pick(text, 'absolute', 'abs')) return 'abs';
  if (pick(text, 'ceil')) return 'ceil';
  if (pick(text, 'floor')) return 'floor';
  return null;
}

function findOperator(text) {
  if (pick(text, 'not equal', '!=', "isn't equal", 'different from')) return '!=';
  if (pick(text, 'equal', '==', 'is the same', 'matches')) return '==';
  if (pick(text, 'greater than or equal', '>=')) return '>=';
  if (pick(text, 'less than or equal', '<=')) return '<=';
  if (pick(text, 'greater', 'more than', '>')) return '>';
  if (pick(text, 'less', 'fewer', '<')) return '<';
  if (pick(text, 'contains', 'includes')) return 'contains';
  if (pick(text, 'starts with', 'begins with')) return 'starts-with';
  if (pick(text, 'ends with')) return 'ends-with';
  return '==';
}

function findTrigger(text) {
  if (pick(text, 'webhook', 'http call', 'incoming request')) return { type: 'webhook', config: { path: '/hook' } };
  if (pick(text, 'schedule', 'cron', 'every day', 'every hour', 'every minute', 'daily', 'hourly')) {
    let cron = '0 * * * *';
    if (pick(text, 'every minute')) cron = '* * * * *';
    else if (pick(text, 'daily', 'every day')) cron = '0 9 * * *';
    return { type: 'schedule', config: { cron } };
  }
  if (pick(text, 'form submission', 'form submit')) return { type: 'form', config: {} };
  if (pick(text, 'database change', 'db change', 'row insert')) return { type: 'database', config: {} };
  if (pick(text, 'file upload')) return { type: 'file-upload', config: {} };
  if (pick(text, 'event', 'when')) return { type: 'event', config: {} };
  return null;
}

// ─── Build mode: turn natural-language into a workflow ─────────────────────

const NODE_GAP_X = 260;
const ROW_Y = 120;

/**
 * Parses a sentence into ordered "steps" the workflow should perform.
 * We use simple imperative-verb detection split by " then ", " and ", commas, etc.
 */
function splitSteps(message) {
  // Strip leading "build/create/make … (that|which) …" framing
  let cleaned = message
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\s*(?:please\s+)?(?:can you\s+)?(?:build|create|make|generate|design|set\s+up|construct|automate)\s+(?:an?\s+)?(?:automation|workflow|flow|pipeline)\s*(?:that|which|to)?\s*/i, '')
    .replace(/^\s*(?:please\s+)?(?:can you\s+)?(?:build|create|make|generate|automate)\s+(?:something\s+)?(?:that|which|to)\s+/i, '');

  // First-pass split: numbered or bullet lists
  const numbered = cleaned.split(/\b(?:\d+[\).]|step \d+:?)/i).map(s => s.trim()).filter(Boolean);
  if (numbered.length > 1) return numbered;

  // Split on sequencing words and on commas/and that connect imperative verbs.
  // Verbs we recognize as the start of a new step (root forms; suffix-tolerant via (?:s|es|ed|ing)?):
  const verbs = '(?:log|print|show|display|output|write|say|tell|wait|delay|pause|sleep|alert|notify|send|fetch|call|request|set|store|save|remember|get|read|use|recall|calculate|compute|add|subtract|multiply|divide|round|check|merge|combine|concat|join|transform|uppercase|lowercase|trim|reverse|replace|debug|inspect|append|prepend)(?:s|es|ed|ing)?';

  const splitRe = new RegExp(
    '\\s*(?:' +
      ',?\\s*then\\s+|' +
      ',?\\s*after\\s+(?:that|which|it)\\s+|' +
      ',?\\s+and\\s+then\\s+|' +
      ';\\s+|' +
      ',\\s+(?=' + verbs + '\\b)|' +
      '\\s+and\\s+(?=' + verbs + '\\b)|' +
      '\\s+then\\s+(?=' + verbs + '\\b)' +
    ')',
    'i',
  );

  return cleaned.split(splitRe).map(s => s.trim()).filter(Boolean);
}

/**
 * Produces a node from a single step phrase. Returns null if no matching node found.
 */
function inferNodeFromStep(step) {
  const s = step.toLowerCase();

  // Wait / Delay
  if (pick(s, 'wait', 'delay', 'pause', 'sleep')) {
    const dur = findDuration(s) ?? { duration: 1, timeUnit: 's' };
    return { type: 'wait', config: dur };
  }

  // Alert / Notification
  if (pick(s, 'alert', 'notify', 'notification', 'show a popup', 'popup')) {
    return {
      type: 'alert',
      config: {
        message: findQuotedString(step) || extractAfter(step, /alert|notify|notification|popup/i) || 'Notification',
        alertType: findAlertType(s),
      },
    };
  }

  // Color Print (must come before plain log if a color is mentioned)
  const color = findColor(s);
  if (color && pick(s, 'log', 'print', 'show', 'display', 'output', 'write', 'say')) {
    return {
      type: 'color',
      config: {
        text: findQuotedString(step) || extractText(step) || 'Hello',
        color,
      },
    };
  }

  // Log / Print
  if (pick(s, 'log', 'print', 'show', 'display', 'output', 'write', 'say')) {
    return {
      type: 'log',
      config: { text: findQuotedString(step) || extractText(step) || 'Hello, World!' },
    };
  }

  // Debug
  if (pick(s, 'debug', 'inspect', 'console')) {
    return { type: 'debug', config: { label: findQuotedString(step) || 'Debug' } };
  }

  // API Request
  const url = findUrl(s);
  if (url || pick(s, 'api', 'http', 'request', 'fetch', 'call endpoint')) {
    return {
      type: 'api-request',
      config: {
        method: findHttpMethod(step),
        url: url || 'https://jsonplaceholder.typicode.com/posts/1',
      },
    };
  }

  // Set Variable
  if (pick(s, 'set variable', 'store', 'save the value', 'remember')) {
    const varName = (s.match(/(?:variable|to|store|remember)\s+([a-z_][\w]*)/i) || [])[1] || 'myVar';
    const varValue = findQuotedString(step) || '';
    return { type: 'set-variable', config: { varName, varValue } };
  }
  // Get Variable
  if (pick(s, 'get variable', 'read variable', 'use variable', 'recall')) {
    const varName = (s.match(/(?:variable|read|get|use|recall)\s+([a-z_][\w]*)/i) || [])[1] || 'myVar';
    return { type: 'get-variable', config: { varName } };
  }

  // Math
  const mathOp = findMathOp(' ' + s + ' ');
  if (mathOp || pick(s, 'calculate', 'compute', 'math')) {
    const num = (s.match(/-?\d+(?:\.\d+)?/) || [])[0];
    return {
      type: 'math',
      config: {
        mathOperation: mathOp || 'add',
        operand: num !== undefined ? parseFloat(num) : 0,
      },
    };
  }

  // Condition
  if (pick(s, 'if ', 'when ', 'condition', 'check whether', 'check if')) {
    const op = findOperator(s);
    const right = findQuotedString(step) || '';
    return { type: 'condition', config: { leftValue: '', operator: op, rightValue: right } };
  }

  // Transform Text
  const transformOp = findTransformOp(s);
  if (transformOp) {
    return { type: 'transform', config: { operation: transformOp } };
  }

  // Merge
  if (pick(s, 'merge', 'combine', 'concat', 'join')) {
    return { type: 'merge', config: { separator: ' · ' } };
  }

  return null;
}

function extractAfter(step, re) {
  const idx = step.search(re);
  if (idx < 0) return null;
  return step.slice(idx).replace(re, '').replace(/^[\s,:.-]+/, '').trim() || null;
}

function extractText(step) {
  // For "log hello world", "logs hello world", "printing hello" → "hello world"
  const m = step.match(/(?:log|print|show|display|output|write|say|tell)(?:s|es|ed|ing)?\s+(.+)/i);
  if (!m) return null;
  let raw = m[1].replace(/^["“']|["”']$/g, '').replace(/[.!?]$/, '').trim();
  // Strip trailing color modifier "in blue" / "in #fff"
  raw = raw.replace(/\s+in\s+(?:#[0-9a-f]{3,6}|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|pink|rose|black|white|gray|grey)\s*$/i, '').trim();
  return raw || null;
}

/**
 * Creates a port-to-port connection between two adjacent nodes if their ports match.
 * Pairs the first available output of `from` to the first compatible input of `to`.
 */
function autoConnect(from, to) {
  const outPort = preferredOutputPort(from);
  const inPort = preferredInputPort(to);
  if (!outPort || !inPort) return null;
  return {
    id: uid('conn'),
    fromNodeId: from.id,
    fromPort: outPort,
    toNodeId: to.id,
    toPort: inPort,
  };
}

function preferredOutputPort(node) {
  switch (node.type) {
    case 'condition':   return 'true';
    case 'api-request': return 'response';
    default:            return 'output';
  }
}
function preferredInputPort(node) {
  switch (node.type) {
    case 'log':           return 'text';
    case 'color':         return 'text';
    case 'transform':     return 'text';
    case 'set-variable':  return 'value';
    case 'merge':         return 'input1';
    default:              return 'input';
  }
}

function buildWorkflowFromMessage(message) {
  const steps = splitSteps(message);
  const nodes = [];
  const missing = [];

  steps.forEach((step, i) => {
    const inferred = inferNodeFromStep(step);
    if (!inferred) {
      missing.push(step);
      return;
    }
    nodes.push({
      id: uid('node'),
      type: inferred.type,
      position: { x: 60 + i * NODE_GAP_X, y: ROW_Y },
      config: inferred.config,
      status: 'idle',
    });
  });

  const connections = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const c = autoConnect(nodes[i], nodes[i + 1]);
    if (c) connections.push(c);
  }

  return { nodes, connections, missing };
}

// ─── Mode router ────────────────────────────────────────────────────────────

function classifyMode(message, ctx) {
  const m = message.toLowerCase().trim();
  const hasWf = ctx?.workflow?.nodes?.length > 0;

  // Explicit build verbs
  if (/\b(create|build|make|generate|design|set up|construct)\b.*(workflow|automation|flow|pipeline)/i.test(message)) return 'build';
  if (/^(create|build|make|generate|design|set up|automate)\b/i.test(message)) return 'build';

  // Edit verbs (require an existing workflow)
  if (hasWf && /\b(add|insert|remove|delete|change|edit|update|modify|replace|swap)\b/i.test(message)) return 'edit';

  // Debug / explain
  if (/\b(why|debug|fix|broken|fails?|failed|error|not working|explain|what does (this|my) workflow)/i.test(message)) return 'debug';

  // Trigger setup
  if (/\b(trigger|run automatically|on a schedule|every (day|hour|minute)|webhook|cron)\b/i.test(message)) return 'trigger';

  return 'chat';
}

// ─── Chat mode: Q&A over the platform ───────────────────────────────────────

function answerChat(message, ctx) {
  const m = message.toLowerCase();

  // Greetings
  if (/^(hi|hello|hey|yo|sup|good (morning|afternoon|evening))\b/.test(m)) {
    return {
      reply: "Hey! I'm your automation assistant. Ask me anything about the platform — or describe an automation you'd like me to build (e.g. \"log hello in blue, wait 3s, then alert success\").",
      suggestions: [
        'What can the Condition node do?',
        'Build: log "Hi" in blue, wait 2s, then show success alert',
        'Why might my workflow fail?',
      ],
    };
  }

  // Differences
  if (pick(m, 'difference between log and debug')) {
    return {
      reply: '**Log** prints a text message you author. **Debug** inspects whatever value flows in through its input port — it\'s for examining what a previous node produced. Use Log for messages, Debug for inspection.',
    };
  }
  if (pick(m, 'difference between alert and log')) {
    return {
      reply: '**Log** prints plain text. **Alert** is a styled notification with info/success/warning/error level — use it for things that should stand out.',
    };
  }
  if (pick(m, 'difference between set variable', 'difference between set-variable')) {
    return {
      reply: '**Set Variable** writes a value into a named slot. **Get Variable** reads it back later. Variables live for one workflow run — they\'re cleared between runs.',
    };
  }

  // "What does X do?" — node lookups
  for (const [type, info] of Object.entries(NODE_KNOWLEDGE)) {
    const label = info.label.toLowerCase();
    if (m.includes(label) || m.includes(type) || m.includes(type.replace('-', ' '))) {
      if (pick(m, 'what', 'how', 'does', 'do', 'tell me', 'explain')) {
        return { reply: `**${info.label}** — ${info.blurb}` };
      }
    }
  }

  // How to connect nodes
  if (pick(m, 'connect', 'wire', 'link nodes', 'how do i connect')) {
    return {
      reply: 'Click and drag from a node\'s **output port** (right side) to another node\'s **input port** (left side). The connection follows port-aware rules: the value from the output port becomes available on the connected input.',
    };
  }

  // How to run
  if (pick(m, 'how do i run', 'execute', 'how to run')) {
    return {
      reply: 'Click the **Run** button in the header. The backend executes nodes in topological order and the canvas animates each node from running → success/error.',
    };
  }

  // Why fails
  if (pick(m, 'why did my workflow fail', 'why is it failing', 'why fail')) {
    return {
      reply: 'Common causes:\n\n1. **Missing input** — a node expects a connected port but it\'s empty.\n2. **Math divide by zero** — Math node throws.\n3. **Condition right-side blank** — defaults to comparing against `""`.\n4. **API URL invalid** — though by default we mock responses.\n\nSelect the failing node (highlighted red after a run) to see its config in the Properties panel.',
    };
  }

  // Triggers list
  if (pick(m, 'what triggers', 'list triggers', 'available triggers')) {
    return {
      reply: 'Supported triggers:\n\n- **Manual** — Run button (default)\n- **Schedule** — cron-based\n- **Webhook** — incoming HTTP\n- **Event** — internal event bus\n- **Form submission**\n- **Database change**\n- **File upload**\n\nDescribe an automation that should run "every hour" or "on webhook" and I\'ll attach the right trigger.',
    };
  }

  // Node list
  if (pick(m, 'list nodes', 'all nodes', 'available nodes', 'what nodes', 'node types')) {
    const lines = Object.entries(NODE_KNOWLEDGE)
      .map(([type, info]) => `- **${info.label}** — ${info.blurb}`).join('\n');
    return { reply: `Available nodes:\n\n${lines}` };
  }

  // Workflow context aware
  if (ctx?.workflow?.nodes?.length > 0 && pick(m, 'my workflow', 'this workflow', 'current workflow')) {
    return explainWorkflow(ctx.workflow);
  }

  // Fallback
  return {
    reply: "I'm not sure I caught that. Try asking about a node (e.g. \"what does the Condition node do?\"), describe an automation to build, or ask me to explain your current workflow.",
    suggestions: [
      'What nodes are available?',
      'Build: every hour, fetch the API and log the response',
      'Explain my current workflow',
    ],
  };
}

// ─── Debug mode: explain or troubleshoot the user's workflow ───────────────

function explainWorkflow(workflow) {
  const { nodes = [], connections = [] } = workflow || {};
  if (nodes.length === 0) {
    return { reply: 'Your workflow is empty — drag nodes onto the canvas, or describe what you want and I\'ll generate one.' };
  }

  const order = topologicalSort(nodes, connections);
  const steps = order.map((id, i) => {
    const n = nodes.find(x => x.id === id);
    if (!n) return null;
    const info = NODE_KNOWLEDGE[n.type];
    const label = info?.label || n.type;
    return `${i + 1}. **${label}** — ${describeNode(n)}`;
  }).filter(Boolean).join('\n');

  return {
    reply: `Here\'s what your workflow does:\n\n${steps}\n\n${connections.length} connection${connections.length === 1 ? '' : 's'} between ${nodes.length} node${nodes.length === 1 ? '' : 's'}.`,
  };
}

function describeNode(n) {
  const c = n.config || {};
  switch (n.type) {
    case 'log':           return `prints "${c.text || ''}"`;
    case 'color':         return `prints "${c.text || ''}" in ${c.color || 'default'}`;
    case 'debug':         return `inspects input as "${c.label || 'Debug'}"`;
    case 'alert':         return `${c.alertType || 'info'} alert: "${c.message || ''}"`;
    case 'wait':          return `pauses ${c.duration ?? 1}${c.timeUnit ?? 's'}`;
    case 'condition':     return `checks input ${c.operator || '=='} "${c.rightValue || ''}"`;
    case 'set-variable':  return `sets ${c.varName || '?'} = "${c.varValue || ''}"`;
    case 'get-variable':  return `reads ${c.varName || '?'}`;
    case 'math':          return `${c.mathOperation || 'add'} ${c.operand ?? 0}`;
    case 'merge':         return `joins inputs with "${c.separator ?? ' · '}"`;
    case 'transform':     return `transforms text via ${c.operation || 'uppercase'}`;
    case 'api-request':   return `${c.method || 'GET'} ${c.url || ''}`;
    default:              return n.type;
  }
}

function topologicalSort(nodes, connections) {
  const inDeg = {}, adj = {};
  for (const n of nodes) { inDeg[n.id] = 0; adj[n.id] = []; }
  for (const c of connections) {
    if (adj[c.fromNodeId]) adj[c.fromNodeId].push(c.toNodeId);
    if (inDeg[c.toNodeId] !== undefined) inDeg[c.toNodeId]++;
  }
  const q = nodes.filter(n => inDeg[n.id] === 0).map(n => n.id);
  const out = [];
  while (q.length) {
    const id = q.shift();
    out.push(id);
    for (const nx of adj[id]) if (--inDeg[nx] === 0) q.push(nx);
  }
  return out.length === nodes.length ? out : nodes.map(n => n.id);
}

// ─── Edit mode: instructions to mutate an existing workflow ────────────────

function planEdit(message, ctx) {
  const wf = ctx?.workflow || { nodes: [], connections: [] };
  const m = message.toLowerCase();

  if (/\b(remove|delete)\b/.test(m)) {
    // Try to identify node by type or label
    for (const [type, info] of Object.entries(NODE_KNOWLEDGE)) {
      if (m.includes(info.label.toLowerCase()) || m.includes(type)) {
        const target = wf.nodes.find(n => n.type === type);
        if (target) {
          return {
            reply: `I'll remove the **${info.label}** node from your workflow. Apply to confirm.`,
            workflow: {
              nodes: wf.nodes.filter(n => n.id !== target.id),
              connections: (wf.connections || []).filter(c => c.fromNodeId !== target.id && c.toNodeId !== target.id),
            },
          };
        }
      }
    }
    return { reply: "I couldn't tell which node to remove. Try \"remove the alert node\" or \"delete the wait node\"." };
  }

  if (/\b(add|insert|append)\b/.test(m)) {
    const inferred = inferNodeFromStep(message);
    if (!inferred) {
      return { reply: "I'm not sure which node to add. Try \"add a wait node for 2 seconds\" or \"add a log that prints Hello\"." };
    }
    const last = wf.nodes[wf.nodes.length - 1];
    const newNode = {
      id: uid('node'),
      type: inferred.type,
      position: {
        x: last ? last.position.x + NODE_GAP_X : 60,
        y: last ? last.position.y : ROW_Y,
      },
      config: inferred.config,
      status: 'idle',
    };
    const newConnections = [...(wf.connections || [])];
    if (last) {
      const c = autoConnect(last, newNode);
      if (c) newConnections.push(c);
    }
    return {
      reply: `I'll append a **${NODE_KNOWLEDGE[inferred.type].label}** node to the end of your workflow. Apply to confirm.`,
      workflow: { nodes: [...wf.nodes, newNode], connections: newConnections },
    };
  }

  return { reply: "I can add or remove nodes. Try \"add a wait node\" or \"remove the alert\"." };
}

// ─── Build mode reply formatter ─────────────────────────────────────────────

function buildReply(message, ctx) {
  const { nodes, connections, missing } = buildWorkflowFromMessage(message);
  const trigger = findTrigger(message);

  if (nodes.length === 0) {
    return {
      reply: "I couldn't identify any specific actions in your description. Try something concrete like:\n\n- \"Log Hello in blue, wait 3 seconds, then show a success alert\"\n- \"Fetch GET https://api.example.com and log the response\"\n- \"Set variable name to John, then log Hello, John\"",
    };
  }

  const stepList = nodes.map((n, i) => {
    const info = NODE_KNOWLEDGE[n.type];
    return `${i + 1}. **${info.label}** — ${describeNode(n)}`;
  }).join('\n');

  let reply = `Here's the automation I'll create:\n\n${stepList}`;
  if (trigger) reply += `\n\n**Trigger:** ${trigger.type}${trigger.config?.cron ? ` (${trigger.config.cron})` : ''}`;
  if (missing.length > 0) reply += `\n\n_I couldn't map: ${missing.map(s => `"${s}"`).join(', ')} — they were skipped._`;
  reply += `\n\nClick **Apply to canvas** to add these ${nodes.length} node${nodes.length === 1 ? '' : 's'}.`;

  return { reply, workflow: { nodes, connections }, trigger };
}

// ─── Public entry point ────────────────────────────────────────────────────

export function generateAssistantResponse(message, ctx = {}) {
  const trimmed = (message || '').trim();
  if (!trimmed) {
    return { mode: 'chat', reply: 'Type a message to get started.' };
  }

  const mode = classifyMode(trimmed, ctx);

  if (mode === 'build') {
    return { mode, ...buildReply(trimmed, ctx) };
  }

  if (mode === 'edit') {
    return { mode, ...planEdit(trimmed, ctx) };
  }

  if (mode === 'debug') {
    if (/\b(explain|what does)\b/i.test(trimmed) && ctx?.workflow?.nodes?.length) {
      return { mode, ...explainWorkflow(ctx.workflow) };
    }
    return {
      mode,
      ...answerChat(trimmed, ctx),
    };
  }

  if (mode === 'trigger') {
    const trigger = findTrigger(trimmed) || { type: 'manual', config: {} };
    const build = buildWorkflowFromMessage(trimmed);
    if (build.nodes.length > 0) {
      return {
        mode: 'build',
        reply: `I'll create the automation with a **${trigger.type}** trigger.\n\n` +
          build.nodes.map((n, i) => `${i + 1}. **${NODE_KNOWLEDGE[n.type].label}** — ${describeNode(n)}`).join('\n') +
          `\n\nClick **Apply to canvas** to add these nodes.`,
        workflow: { nodes: build.nodes, connections: build.connections },
        trigger,
      };
    }
    return {
      mode,
      reply: `I'll set up a **${trigger.type}** trigger. Now describe the actions to run when it fires (e.g. "log hello and send a success alert").`,
      trigger,
    };
  }

  // Default chat mode
  return { mode: 'chat', ...answerChat(trimmed, ctx) };
}
