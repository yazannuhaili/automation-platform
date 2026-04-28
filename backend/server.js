import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';
import nodesRouter from './routes/nodes.js';
import workflowsRouter from './routes/workflows.js';
import aiRouter from './routes/ai.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: /^http:\/\/localhost/ }));
app.use(express.json());

app.use('/nodes', nodesRouter);
app.use('/workflows', workflowsRouter);
app.use('/ai', aiRouter);

// Serve built frontend in production
const distPath = join(__dirname, '../frontend/dist');
app.use(express.static(distPath));
app.get('*', (_req, res) => {
  res.sendFile(join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(
    process.env.GROQ_API_KEY
      ? '✓ Groq AI enabled (Llama 3.3 70B)'
      : '⚠ GROQ_API_KEY not set — AI assistant will use limited local fallback. Add it to backend/.env to enable real LLM responses.'
  );
});
