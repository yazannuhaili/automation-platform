import { Router } from 'express';
import { getNodeDefinitions } from '../nodes/registry.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json(getNodeDefinitions());
});

export default router;
