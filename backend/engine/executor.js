/**
 * Workflow execution engine.
 * Matches the node types and log message format used by the frontend UI.
 * Uses port-aware connections: { fromNodeId, fromPort, toNodeId, toPort }
 */

// ─── Topological sort (Kahn's algorithm) ─────────────────────────────────────

function topologicalSort(nodes, connections) {
  const inDeg = {};
  const adj = {};
  for (const n of nodes) { inDeg[n.id] = 0; adj[n.id] = []; }
  for (const c of connections) {
    if (adj[c.fromNodeId]) adj[c.fromNodeId].push(c.toNodeId);
    if (inDeg[c.toNodeId] !== undefined) inDeg[c.toNodeId]++;
  }
  const queue = nodes.filter(n => inDeg[n.id] === 0).map(n => n.id);
  const order = [];
  while (queue.length) {
    const id = queue.shift();
    order.push(id);
    for (const next of adj[id]) {
      if (--inDeg[next] === 0) queue.push(next);
    }
  }
  // If cycle, fall back to node insertion order
  return order.length === nodes.length ? order : nodes.map(n => n.id);
}

// ─── Port-aware input lookup ──────────────────────────────────────────────────

function getInput(nodeId, portId, connections, outputs) {
  const conn = connections.find(c => c.toNodeId === nodeId && c.toPort === portId);
  if (!conn) return '';
  return outputs[`${conn.fromNodeId}:${conn.fromPort}`] ?? '';
}

// ─── Node executors ───────────────────────────────────────────────────────────

function execLog(node, connections, outputs) {
  const text = (node.config.text || getInput(node.id, 'text', connections, outputs) || '').trim() || '(empty)';
  outputs[`${node.id}:output`] = text;
  return { level: 'success', message: text, output: { output: text } };
}

function execColor(node, connections, outputs) {
  const text = (node.config.text || getInput(node.id, 'text', connections, outputs) || '').trim() || '(empty)';
  const color = node.config.color || '#6366f1';
  outputs[`${node.id}:output`] = text;
  return {
    level: 'success',
    message: `<span style="color:${color};font-weight:600">${text}</span>`,
    output: { output: text },
  };
}

function execDebug(node, connections, outputs) {
  const input = getInput(node.id, 'input', connections, outputs);
  const label = node.config.label || 'Debug';
  outputs[`${node.id}:output`] = input;
  const msg = `<span style="color:#64748b;font-weight:600">[${label}]</span> ${
    input ? `"${input}"` : '<span style="color:#94a3b8">(no input connected)</span>'
  }`;
  return { level: 'info', message: msg, output: { output: input } };
}

function execAlert(node, connections, outputs) {
  const message = node.config.message || getInput(node.id, 'input', connections, outputs) || '';
  const type = node.config.alertType || 'info';
  const colors = { info: '#3b82f6', success: '#22c55e', warning: '#f59e0b', error: '#ef4444' };
  outputs[`${node.id}:output`] = message;
  const msg = `🔔 <span style="color:${colors[type]};font-weight:600">[${type.toUpperCase()}]</span> ${message || '(empty message)'}`;
  const levelMap = { info: 'info', success: 'success', warning: 'warning', error: 'error' };
  return { level: levelMap[type] || 'info', message: msg, output: { output: message } };
}

function execWait(node, connections, outputs) {
  const dur = node.config.duration ?? 1;
  const unit = node.config.timeUnit ?? 's';
  const passthrough = getInput(node.id, 'input', connections, outputs);
  outputs[`${node.id}:output`] = passthrough;
  return {
    level: 'info',
    message: `⏱ Waited <strong>${dur}${unit}</strong> — execution resumed`,
    output: { output: passthrough },
  };
}

function execCondition(node, connections, outputs) {
  const left = node.config.leftValue || getInput(node.id, 'input', connections, outputs) || '';
  const op   = node.config.operator || '==';
  const right = node.config.rightValue || '';
  let result = false;
  switch (op) {
    case '==':          result = String(left) === String(right); break;
    case '!=':          result = String(left) !== String(right); break;
    case '>':           result = parseFloat(left) > parseFloat(right); break;
    case '<':           result = parseFloat(left) < parseFloat(right); break;
    case '>=':          result = parseFloat(left) >= parseFloat(right); break;
    case '<=':          result = parseFloat(left) <= parseFloat(right); break;
    case 'contains':    result = String(left).includes(String(right)); break;
    case 'starts-with': result = String(left).startsWith(String(right)); break;
    case 'ends-with':   result = String(left).endsWith(String(right)); break;
  }
  const val = getInput(node.id, 'input', connections, outputs) || left;
  outputs[`${node.id}:true`]  = result ? val : '';
  outputs[`${node.id}:false`] = result ? '' : val;
  const rc = result ? '#22c55e' : '#ef4444';
  const msg = `🔀 <strong>${left || '(input)'} ${op} ${right || '""'}</strong> → <span style="color:${rc};font-weight:700">${result ? 'TRUE' : 'FALSE'}</span>`;
  return { level: 'info', message: msg, output: { true: outputs[`${node.id}:true`], false: outputs[`${node.id}:false`] } };
}

function execSetVariable(node, connections, outputs, variables) {
  const varName = (node.config.varName || 'variable').trim();
  const connected = getInput(node.id, 'value', connections, outputs);
  const varValue = connected || node.config.varValue || '';
  variables[varName] = varValue;
  outputs[`${node.id}:output`] = varValue;
  const msg = `💾 Set <span style="color:#0ea5e9;font-weight:600">${varName}</span> = <span style="color:#64748b">"${varValue}"</span>`;
  return { level: 'info', message: msg, output: { output: varValue } };
}

function execGetVariable(node, connections, outputs, variables) {
  const varName = (node.config.varName || 'variable').trim();
  const value = variables[varName];
  outputs[`${node.id}:output`] = value ?? '';
  if (value === undefined) {
    return {
      level: 'warning',
      message: `📖 Get <span style="color:#06b6d4;font-weight:600">${varName}</span> → <span style="color:#ef4444">(not set)</span>`,
      output: { output: '' },
    };
  }
  return {
    level: 'info',
    message: `📖 Get <span style="color:#06b6d4;font-weight:600">${varName}</span> → <span style="color:#64748b">"${value}"</span>`,
    output: { output: value },
  };
}

function execMath(node, connections, outputs) {
  const inputStr = getInput(node.id, 'input', connections, outputs);
  const input = parseFloat(inputStr || '0') || 0;
  const op = node.config.mathOperation || 'add';
  const operand = node.config.operand ?? 0;
  const symbols = { add: '+', subtract: '−', multiply: '×', divide: '÷', modulo: '%', power: '^', round: '≈', abs: '|x|', ceil: '⌈⌉', floor: '⌊⌋' };

  let result;
  switch (op) {
    case 'add':      result = input + operand; break;
    case 'subtract': result = input - operand; break;
    case 'multiply': result = input * operand; break;
    case 'divide':
      if (operand === 0) throw new Error('Division by zero');
      result = input / operand;
      break;
    case 'modulo':   result = input % operand; break;
    case 'power':    result = Math.pow(input, operand); break;
    case 'round':    result = Math.round(input); break;
    case 'abs':      result = Math.abs(input); break;
    case 'ceil':     result = Math.ceil(input); break;
    case 'floor':    result = Math.floor(input); break;
    default:         result = input;
  }
  outputs[`${node.id}:output`] = String(result);
  const sym = symbols[op] || op;
  const noOperand = ['round', 'abs', 'ceil', 'floor'].includes(op);
  const opPart = noOperand ? '' : ` ${sym} ${operand}`;
  const formatted = Number.isInteger(result) ? result : result.toFixed(4);
  return {
    level: 'info',
    message: `🔢 Math: ${input}${opPart} = <strong>${formatted}</strong>`,
    output: { output: String(result) },
  };
}

function execMerge(node, connections, outputs) {
  const a = getInput(node.id, 'input1', connections, outputs);
  const b = getInput(node.id, 'input2', connections, outputs);
  const sep = node.config.separator ?? ', ';
  const parts = [a, b].filter(Boolean);
  const result = parts.join(sep);
  outputs[`${node.id}:output`] = result;
  return {
    level: 'info',
    message: `🔗 Merge: <span style="color:#a855f7">"${a || '(empty)'}"</span> + <span style="color:#a855f7">"${b || '(empty)'}"</span> → <strong>"${result}"</strong>`,
    output: { output: result },
  };
}

function execTransform(node, connections, outputs) {
  const text = getInput(node.id, 'text', connections, outputs) || node.config.text || 'Hello World';
  const op = node.config.operation || 'uppercase';
  let result = text;
  switch (op) {
    case 'uppercase': result = text.toUpperCase(); break;
    case 'lowercase': result = text.toLowerCase(); break;
    case 'trim':      result = text.trim(); break;
    case 'reverse':   result = text.split('').reverse().join(''); break;
    case 'replace':   result = text.replaceAll(node.config.searchValue || '', node.config.replaceValue || ''); break;
    case 'append':    result = text + (node.config.appendValue || ''); break;
    case 'prepend':   result = (node.config.prependValue || '') + text; break;
  }
  outputs[`${node.id}:output`] = result;
  return {
    level: 'success',
    message: `✨ Transform [<span style="color:#10b981;font-weight:600">${op}</span>]: <strong>"${result}"</strong>`,
    output: { output: result },
  };
}

function execApiRequest(node, connections, outputs) {
  const method = node.config.method || 'GET';
  const url = node.config.url || '';

  // Simulate API response (real HTTP calls could be added here)
  const mockResponses = {
    GET:    { status: 200, data: { id: 1, title: 'Mock Response', userId: 1 } },
    POST:   { status: 201, data: { id: 101, created: true } },
    PUT:    { status: 200, data: { updated: true } },
    PATCH:  { status: 200, data: { patched: true } },
    DELETE: { status: 204, data: null },
  };
  const resp = mockResponses[method] || mockResponses.GET;
  const respJson = JSON.stringify(resp.data);
  const statusCode = resp.status;
  const statusColor = statusCode < 300 ? '#22c55e' : '#ef4444';
  const host = url.replace(/^https?:\/\//, '').split('/')[0] || 'example.com';

  outputs[`${node.id}:response`] = respJson;
  outputs[`${node.id}:error`] = '';

  return {
    level: 'success',
    message: `🌐 <span style="color:#3b82f6;font-weight:600">${method}</span> ${host} → <span style="color:${statusColor};font-weight:600">${statusCode}</span> — ${respJson}`,
    output: { response: respJson, error: '' },
  };
}

// ─── Main execution entry point ───────────────────────────────────────────────

export function executeWorkflow(workflow) {
  const { nodes, connections } = workflow;
  const startTime = Date.now();

  if (!nodes || nodes.length === 0) {
    return { success: false, duration: 0, executionOrder: [], nodeResults: {} };
  }

  const order = topologicalSort(nodes, connections || []);
  const nodeMap = Object.fromEntries(nodes.map(n => [n.id, n]));
  const outputs = {};       // keyed as "nodeId:portId"
  const variables = {};     // shared variable store across the workflow
  const nodeResults = {};

  for (const nodeId of order) {
    const node = nodeMap[nodeId];
    if (!node) continue;

    try {
      let result;
      switch (node.type) {
        case 'log':           result = execLog(node, connections, outputs); break;
        case 'color':         result = execColor(node, connections, outputs); break;
        case 'debug':         result = execDebug(node, connections, outputs); break;
        case 'alert':         result = execAlert(node, connections, outputs); break;
        case 'wait':          result = execWait(node, connections, outputs); break;
        case 'condition':     result = execCondition(node, connections, outputs); break;
        case 'set-variable':  result = execSetVariable(node, connections, outputs, variables); break;
        case 'get-variable':  result = execGetVariable(node, connections, outputs, variables); break;
        case 'math':          result = execMath(node, connections, outputs); break;
        case 'merge':         result = execMerge(node, connections, outputs); break;
        case 'transform':     result = execTransform(node, connections, outputs); break;
        case 'api-request':   result = execApiRequest(node, connections, outputs); break;
        default:
          result = { level: 'info', message: `Node type "${node.type}" executed`, output: {} };
      }
      nodeResults[nodeId] = result;
    } catch (err) {
      nodeResults[nodeId] = { level: 'error', message: `Error: ${err.message}`, output: {} };
    }
  }

  return {
    success: true,
    duration: Date.now() - startTime,
    executionOrder: order,
    nodeResults,
  };
}
