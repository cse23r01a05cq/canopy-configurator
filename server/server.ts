import express from 'express';
import cors from 'cors';
import { pricingRouter } from './routes/pricing.js';
import { cartRouter } from './routes/cart.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'canopy-configurator-api',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/pricing', pricingRouter);
app.use('/api/cart', cartRouter);

app.listen(PORT, () => {
  console.log(`[API] Canopy Configurator server listening on http://localhost:${PORT}`);
});
