import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';
import nodesRouter from './routes/nodes.js';
import workflowsRouter from './routes/workflows.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: /^http:\/\/localhost/ }));
app.use(express.json());

app.use('/nodes', nodesRouter);
app.use('/workflows', workflowsRouter);

// Serve built frontend in production
const distPath = join(__dirname, '../frontend/dist');
app.use(express.static(distPath));
app.get('*', (_req, res) => {
  res.sendFile(join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
