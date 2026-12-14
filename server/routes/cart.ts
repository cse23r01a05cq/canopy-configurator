import { Router } from 'express';
import { shopifyCartService } from '../services/shopifyService.js';
import type { AddToCartRequest } from '../../src/types/configurator.js';

export const cartRouter = Router();

cartRouter.get('/', (_req, res) => {
  res.json({
    integrationMode: 'mock-shopify-storefront',
    items: shopifyCartService.listItems(),
  });
});

cartRouter.post('/add', (req, res) => {
  try {
    const body = req.body as AddToCartRequest;
    if (!body || !body.productId || !body.configurationId || !body.configuration || !body.selectedVariant) {
      res.status(400).json({
        error: 'Invalid cart payload. Required: productId, configurationId, selectedVariant, configuration.',
      });
      return;
    }

    const addedItem = shopifyCartService.addItem(body);
    res.status(201).json({
      success: true,
      integrationMode: 'mock-shopify-storefront',
      notice:
        'Added to local mock Shopify cart. No real Shopify order or checkout session was created.',
      item: addedItem,
      cartCount: shopifyCartService.listItems().length,
    });
  } catch (err) {
    console.error('Cart add error:', err);
    res.status(500).json({ error: 'Failed to add configuration to mock cart.' });
  }
});

cartRouter.delete('/:cartItemId', (req, res) => {
  const removed = shopifyCartService.removeItem(req.params.cartItemId);
  if (!removed) {
    res.status(404).json({ error: 'Cart item not found.' });
    return;
  }
  res.json({ success: true, items: shopifyCartService.listItems() });
});

cartRouter.delete('/', (_req, res) => {
  shopifyCartService.clear();
  res.json({ success: true, items: [] });
});
