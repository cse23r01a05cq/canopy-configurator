import crypto from 'node:crypto';
import type {
  AddToCartRequest,
  MockCartItem,
  SectionId,
} from '../../src/types/configurator.js';
import { calculateConfigurationPricing, isSectionActive } from './pricingEngine.js';

/**
 * Isolated Shopify Integration Boundary (Mock Storefront Service).
 *
 * In production, replace `addConfigurationToCart` with a Storefront GraphQL `cartLinesAdd`
 * mutation calling `https://<shop>.myshopify.com/api/2024-10/graphql.json` using
 * `X-Shopify-Storefront-Access-Token`, attaching `configurationId`, serialized custom
 * attributes, and uploaded asset URLs as line-item properties.
 */
class MockShopifyCartStore {
  private items: MockCartItem[] = [];

  addItem(request: AddToCartRequest): MockCartItem {
    // Re-verify pricing server-side before committing to cart
    const authoritativePricing = calculateConfigurationPricing({
      productId: request.productId,
      frameOption: request.selectedVariant.frameOption,
      sideWallOption: request.selectedVariant.sideWallOption,
      halfWallOption: request.selectedVariant.halfWallOption,
      sections: request.configuration.sections,
      customizations: request.configuration.customizations,
    });

    const activeWallColors: Record<string, string> = {};
    const wallSections: SectionId[] = ['frontWall', 'leftWall', 'rightWall', 'halfWalls'];
    for (const secId of wallSections) {
      if (
        isSectionActive(
          secId,
          request.selectedVariant.sideWallOption,
          request.selectedVariant.halfWallOption
        )
      ) {
        activeWallColors[secId] = request.configuration.sections[secId]?.color ?? '#FFFFFF';
      }
    }

    let totalLogos = 0;
    let totalTexts = 0;
    for (const sec of Object.values(request.configuration.sections)) {
      if (!isSectionActive(sec.id, request.selectedVariant.sideWallOption, request.selectedVariant.halfWallOption)) {
        continue;
      }
      for (const el of sec.elements) {
        if (el.type === 'image') totalLogos += 1;
        else if (el.type === 'text') totalTexts += 1;
      }
    }

    const cartItem: MockCartItem = {
      cartItemId: `cart_${crypto.randomUUID().slice(0, 8)}`,
      shopifyMockLineId: `gid://shopify/CartLine/mock-${crypto.randomUUID().slice(0, 12)}`,
      integrationMode: 'mock-shopify-storefront',
      productId: request.productId,
      productName: request.configuration.productName || '10x10 Logo Canopy Tent',
      configurationId: request.configurationId,
      selectedVariant: request.selectedVariant,
      customizationSummary: {
        roofColor: request.configuration.sections.roof?.color ?? '#FFFFFF',
        activeWallColors,
        totalLogos,
        totalTexts,
        details: request.configuration.customizations ?? [],
      },
      uploadedAssets: request.uploadedAssets ?? [],
      finalPrice: authoritativePricing.totalPrice,
      currency: authoritativePricing.currency,
      configuration: {
        ...request.configuration,
        pricing: authoritativePricing,
      },
      addedAt: new Date().toISOString(),
    };

    this.items.unshift(cartItem);
    return cartItem;
  }

  listItems(): MockCartItem[] {
    return this.items;
  }

  removeItem(cartItemId: string): boolean {
    const before = this.items.length;
    this.items = this.items.filter((i) => i.cartItemId !== cartItemId);
    return this.items.length < before;
  }

  clear(): void {
    this.items = [];
  }
}

export const shopifyCartService = new MockShopifyCartStore();
