import type { PricingBreakdown, PricingCalculateRequest } from '../types/configurator';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export async function fetchCalculatedPricing(
  payload: PricingCalculateRequest,
  signal?: AbortSignal
): Promise<PricingBreakdown> {
  const response = await fetch(`${API_BASE}/api/pricing/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Pricing API responded with status ${response.status}`);
  }

  return (await response.json()) as PricingBreakdown;
}
