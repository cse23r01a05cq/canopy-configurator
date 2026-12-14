import { Router } from 'express';
import { calculateConfigurationPricing, getPricingCatalog } from '../services/pricingEngine.js';
import type { PricingCalculateRequest } from '../../src/types/configurator.js';

export const pricingRouter = Router();

pricingRouter.get('/catalog/:productId', (req, res) => {
  const catalog = getPricingCatalog(req.params.productId);
  res.json(catalog);
});

pricingRouter.post('/calculate', (req, res) => {
  try {
    const body = req.body as PricingCalculateRequest;
    if (!body || !body.productId || !body.frameOption || !body.sideWallOption || !body.halfWallOption) {
      res.status(400).json({
        error: 'Missing required pricing parameters (productId, frameOption, sideWallOption, halfWallOption).',
      });
      return;
    }

    const breakdown = calculateConfigurationPricing(body);
    res.json(breakdown);
  } catch (err) {
    console.error('Pricing calculation error:', err);
    res.status(500).json({ error: 'Failed to calculate dynamic pricing.' });
  }
});
