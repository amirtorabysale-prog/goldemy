import { Router } from 'express';

export function createMarketRoutes({ marketEngine }) {
  const router = Router();

  router.get('/market-data', (req, res) => {
    const snapshot = marketEngine.getSnapshot();
    res.json(snapshot);
  });

  return router;
}