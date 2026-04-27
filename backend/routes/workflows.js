import { Router } from 'express';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';
import { v4 as uuid } from 'uuid';
import { executeWorkflow } from '../engine/executor.js';

const router = Router();
const DATA_DIR = process.env.DATA_DIR || join(dirname(fileURLToPath(import.meta.url)), '../../data');
mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = join(DATA_DIR, 'workflows.json');

function readDB() {
  if (!existsSync(DB_PATH)) return {};
  try { return JSON.parse(readFileSync(DB_PATH, 'utf-8')); }
  catch { return {}; }
}

function writeDB(data) {
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

router.get('/', (_req, res) => {
  const db = readDB();
  const list = Object.values(db)
    .map(({ id, name, nodes, connections, createdAt, updatedAt }) => ({
      id, name, nodes, connections, createdAt, updatedAt,
    }))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  res.json(list);
});

router.get('/:id', (req, res) => {
  const db = readDB();
  const wf = db[req.params.id];
  if (!wf) return res.status(404).json({ error: 'Workflow not found' });
  res.json(wf);
});

router.post('/', (req, res) => {
  const db = readDB();
  const id = uuid();
  const now = new Date().toISOString();
  const workflow = {
    id,
    name: req.body.name || 'Untitled Workflow',
    nodes: req.body.nodes || [],
    connections: req.body.connections || [],
    createdAt: now,
    updatedAt: now,
  };
  db[id] = workflow;
  writeDB(db);
  res.status(201).json(workflow);
});

router.put('/:id', (req, res) => {
  const db = readDB();
  if (!db[req.params.id]) return res.status(404).json({ error: 'Workflow not found' });
  const now = new Date().toISOString();
  db[req.params.id] = {
    ...db[req.params.id],
    name: req.body.name ?? db[req.params.id].name,
    nodes: req.body.nodes ?? db[req.params.id].nodes,
    connections: req.body.connections ?? db[req.params.id].connections,
    updatedAt: now,
  };
  writeDB(db);
  res.json(db[req.params.id]);
});

router.delete('/:id', (req, res) => {
  const db = readDB();
  if (!db[req.params.id]) return res.status(404).json({ error: 'Workflow not found' });
  delete db[req.params.id];
  writeDB(db);
  res.json({ success: true });
});

router.post('/:id/run', (req, res) => {
  const db = readDB();
  const workflow = db[req.params.id];
  if (!workflow) return res.status(404).json({ error: 'Workflow not found' });
  const result = executeWorkflow(workflow);
  res.json(result);
});

export default router;
