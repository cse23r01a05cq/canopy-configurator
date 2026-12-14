import type { AddToCartRequest, MockCartItem } from '../types/configurator';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export interface AddToCartResponse {
  success: boolean;
  integrationMode: 'mock-shopify-storefront';
  notice: string;
  item: MockCartItem;
  cartCount: number;
}

export async function addToMockShopifyCart(payload: AddToCartRequest): Promise<AddToCartResponse> {
  const response = await fetch(`${API_BASE}/api/cart/add`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Failed to add item to cart (${response.status})`);
  }

  return (await response.json()) as AddToCartResponse;
}

export async function fetchMockShopifyCart(): Promise<MockCartItem[]> {
  const response = await fetch(`${API_BASE}/api/cart`);
  if (!response.ok) {
    throw new Error(`Failed to fetch cart (${response.status})`);
  }
  const data = (await response.json()) as { items: MockCartItem[] };
  return data.items ?? [];
}

export async function removeMockCartItem(cartItemId: string): Promise<MockCartItem[]> {
  const response = await fetch(`${API_BASE}/api/cart/${encodeURIComponent(cartItemId)}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error(`Failed to remove cart item (${response.status})`);
  }
  const data = (await response.json()) as { items: MockCartItem[] };
  return data.items ?? [];
}
