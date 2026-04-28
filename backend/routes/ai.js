import { Router } from 'express';
import { callGroq, extractJSON, isGroqEnabled } from '../engine/groqClient.js';
import { generateAssistantResponse } from '../engine/aiAssistant.js';

const router = Router();

/**
 * POST /ai/chat
 * Body: { messages: [{role, content}, ...] }   ← from new UI (preferred)
 *   OR  { message: string, context?: {...} }    ← legacy single-shot
 *
 * Returns: { type: 'workflow'|'question', message, workflow?, agentConfig? }
 */
router.post('/chat', async (req, res) => {
  try {
    const { messages, message, context } = req.body || {};

    // Normalize input — accept both shapes
    const history = Array.isArray(messages) && messages.length > 0
      ? messages
      : (typeof message === 'string' ? [{ role: 'user', content: message }] : null);

    if (!history) {
      return res.status(400).json({ error: 'Provide either "messages" array or "message" string.' });
    }

    // ── Path A: Groq (real LLM, recommended) ──────────────────────────────────
    if (isGroqEnabled()) {
      try {
        const raw = await callGroq(history);
        const parsed = extractJSON(raw);

        if (!parsed.message) parsed.message = "I received your message but couldn't form a proper response. Please try again.";
        if (!parsed.type)    parsed.type = 'question';

        // Sanitize workflow IDs
        if (parsed.type === 'workflow' && parsed.workflow) {
          const wf = parsed.workflow;
          if (!Array.isArray(wf.nodes))       wf.nodes = [];
          if (!Array.isArray(wf.connections)) wf.connections = [];
          wf.nodes       = wf.nodes.map((n, i)       => ({ ...n, id: n.id    || `n${i + 1}` }));
          wf.connections = wf.connections.map((c, i) => ({ ...c, id: c.id    || `c${i + 1}` }));
        }

        return res.json(parsed);
      } catch (err) {
        const msg = err?.message || String(err);
        if (msg.includes('401') || msg.includes('invalid_api_key') || msg.includes('403')) {
          return res.json({
            type: 'question',
            message: '⚠️ Groq API key is invalid. Get a new free key at https://console.groq.com',
          });
        }
        if (msg.includes('429') || msg.includes('rate_limit') || msg.includes('quota')) {
          return res.json({
            type: 'question',
            message: '⚠️ Rate limit reached (Groq free tier = 30 req/min). Please wait a moment.',
          });
        }
        // Any other Groq failure → fall through to local engine
        console.warn('Groq failed, falling back to local engine:', msg);
      }
    }

    // ── Path B: Local pattern-matching fallback ───────────────────────────────
    const lastUser = [...history].reverse().find(m => m.role === 'user');
    const userMessage = lastUser?.content || '';
    const local = generateAssistantResponse(userMessage, context || {});

    // Adapt local engine output to the new UI's expected shape
    const out = {
      type: local.workflow && local.workflow.nodes && local.workflow.nodes.length > 0 ? 'workflow' : 'question',
      message: local.reply,
    };
    if (out.type === 'workflow') {
      out.workflow = {
        name: deriveName(userMessage) || 'AI Generated Workflow',
        nodes: local.workflow.nodes.map((n, i) => ({
          id: n.id || `n${i + 1}`,
          type: n.type,
          config: n.config || {},
        })),
        connections: local.workflow.connections.map((c, i) => ({
          id: c.id || `c${i + 1}`,
          fromNodeId: c.fromNodeId,
          fromPort: c.fromPort,
          toNodeId: c.toNodeId,
          toPort: c.toPort,
        })),
      };
      // Ensure first node is a trigger; prepend if missing
      if (!out.workflow.nodes.some(n => n.type === 'trigger')) {
        const triggerNode = {
          id: 't1',
          type: 'trigger',
          config: { triggerType: local.trigger?.type === 'schedule' ? 'scheduled' : (local.trigger?.type || 'manual'), payload: '' },
        };
        const firstNonTriggerId = out.workflow.nodes[0]?.id;
        out.workflow.nodes = [triggerNode, ...out.workflow.nodes];
        if (firstNonTriggerId) {
          out.workflow.connections = [
            { id: 'tc1', fromNodeId: 't1', fromPort: 'output', toNodeId: firstNonTriggerId, toPort: 'input' },
            ...out.workflow.connections,
          ];
        }
      }
      if (local.trigger) {
        out.agentConfig = {
          triggerType: local.trigger.type === 'schedule' ? 'scheduled' : (local.trigger.type || 'manual'),
          scheduleInterval: 15,
          scheduleUnit: 'minutes',
          description: '',
        };
      }
    }

    return res.json(out);
  } catch (err) {
    console.error('AI route error:', err);
    return res.status(500).json({
      type: 'question',
      message: `⚠️ Something went wrong: ${err?.message || err}`,
    });
  }
});

function deriveName(message) {
  if (!message) return null;
  const trimmed = message.trim().slice(0, 50);
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).replace(/[.!?]+$/, '');
}

export default router;
