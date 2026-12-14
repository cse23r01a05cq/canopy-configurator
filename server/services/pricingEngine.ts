import type {
  FrameOption,
  HalfWallOption,
  PricingBreakdown,
  PricingCalculateRequest,
  PricingLineItem,
  SectionId,
  SideWallOption,
} from '../../src/types/configurator.js';

export interface ProductPricingCatalog {
  productId: string;
  productName: string;
  currency: string;
  basePrice: number; // Canopy + standard 40mm hex aluminum frame ($849 reference price)
  frameAdjustments: Record<FrameOption, { label: string; delta: number }>;
  sideWallPricing: Record<SideWallOption, { label: string; price: number }>;
  halfWallPricing: Record<HalfWallOption, { label: string; price: number }>;
  customizationRules: {
    customFabricColorSurcharge: number; // per non-white dyed section beyond standard white
    multiLocationPrintSetupFee: number; // charged when >2 artwork elements or multiple sections customized
    perAdditionalArtworkFee: number; // charged per artwork element after the first 2 included logos/texts
    doubleSidedArtworkMultiplierFee: number; // extra print prep when double-sided walls also have custom artwork
  };
}

/**
 * Isolated pricing catalog configuration.
 * Replace this data source with a real ERP, CRM, or Shopify Metaobject pricing lookup in production.
 */
const PRICING_CATALOG: Record<string, ProductPricingCatalog> = {
  'custom-canopy-10x10': {
    productId: 'custom-canopy-10x10',
    productName: '10x10 Logo Canopy Tent',
    currency: 'USD',
    basePrice: 849,
    frameAdjustments: {
      'with-frame': { label: 'Canopy with 40mm Hex Aluminum Frame', delta: 0 },
      'canopy-only': { label: 'Canopy Top Only (No Frame)', delta: -260 },
      'light-up-frame': { label: 'Canopy with LED Light-Up Frame Kit', delta: 195 },
    },
    sideWallPricing: {
      'no-walls': { label: 'No Side Walls', price: 0 },
      '1-wall-single': { label: '1 Full Wall (Single-Sided Print)', price: 149 },
      '3-walls-single': { label: '3 Full Walls (Single-Sided Print)', price: 389 },
      '1-wall-double': { label: '1 Full Wall (Double-Sided Print)', price: 229 },
      '3-walls-double': { label: '3 Full Walls (Double-Sided Print)', price: 549 },
    },
    halfWallPricing: {
      none: { label: 'No Half Walls', price: 0 },
      'set-of-2-single': { label: 'Set of 2 Half Walls (Single-Sided Print)', price: 179 },
      'set-of-2-double': { label: 'Set of 2 Half Walls (Double-Sided Print)', price: 259 },
    },
    customizationRules: {
      customFabricColorSurcharge: 25,
      multiLocationPrintSetupFee: 35,
      perAdditionalArtworkFee: 18,
      doubleSidedArtworkMultiplierFee: 45,
    },
  },
};

export function getPricingCatalog(productId: string): ProductPricingCatalog {
  return PRICING_CATALOG[productId] ?? PRICING_CATALOG['custom-canopy-10x10'];
}

export function isSectionActive(
  sectionId: SectionId,
  sideWallOption: SideWallOption,
  halfWallOption: HalfWallOption
): boolean {
  if (sectionId === 'roof') return true;
  if (sectionId === 'frontWall') return sideWallOption !== 'no-walls';
  if (sectionId === 'leftWall' || sectionId === 'rightWall') {
    return sideWallOption === '3-walls-single' || sideWallOption === '3-walls-double';
  }
  if (sectionId === 'halfWalls') return halfWallOption !== 'none';
  return false;
}

export function calculateConfigurationPricing(
  payload: PricingCalculateRequest
): PricingBreakdown {
  const catalog = getPricingCatalog(payload.productId);
  const frameRule =
    catalog.frameAdjustments[payload.frameOption] ?? catalog.frameAdjustments['with-frame'];
  const sideWallRule =
    catalog.sideWallPricing[payload.sideWallOption] ?? catalog.sideWallPricing['no-walls'];
  const halfWallRule =
    catalog.halfWallPricing[payload.halfWallOption] ?? catalog.halfWallPricing.none;

  const lineItems: PricingLineItem[] = [
    {
      code: 'BASE_CANOPY_10X10',
      label: `${catalog.productName} (Base Kit)`,
      amount: catalog.basePrice,
    },
  ];

  if (frameRule.delta !== 0) {
    lineItems.push({
      code: `FRAME_${payload.frameOption.toUpperCase()}`,
      label: frameRule.label,
      amount: frameRule.delta,
    });
  }

  if (sideWallRule.price > 0) {
    lineItems.push({
      code: `SIDEWALL_${payload.sideWallOption.toUpperCase()}`,
      label: sideWallRule.label,
      amount: sideWallRule.price,
    });
  }

  if (halfWallRule.price > 0) {
    lineItems.push({
      code: `HALFWALL_${payload.halfWallOption.toUpperCase()}`,
      label: halfWallRule.label,
      amount: halfWallRule.price,
    });
  }

  // Dynamic customization cost calculation based on active sections
  let customColorSections = 0;
  let totalLogos = 0;
  let totalTexts = 0;
  let customizedSectionsCount = 0;

  const sectionIds: SectionId[] = ['roof', 'frontWall', 'leftWall', 'rightWall', 'halfWalls'];
  for (const secId of sectionIds) {
    if (!isSectionActive(secId, payload.sideWallOption, payload.halfWallOption)) continue;
    const sec = payload.sections?.[secId];
    if (!sec) continue;

    if (sec.color && sec.color.toUpperCase() !== '#FFFFFF') {
      customColorSections += 1;
    }

    const elements = Array.isArray(sec.elements) ? sec.elements : [];
    if (elements.length > 0) {
      customizedSectionsCount += 1;
      for (const el of elements) {
        if (el.type === 'image') totalLogos += 1;
        else if (el.type === 'text') totalTexts += 1;
      }
    }
  }

  let customizationCost = 0;
  const rules = catalog.customizationRules;

  if (customColorSections > 0) {
    const colorFee = customColorSections * rules.customFabricColorSurcharge;
    customizationCost += colorFee;
    lineItems.push({
      code: 'CUSTOM_DYE_COLORS',
      label: `Custom Dye-Sublimation Fabric Color (${customColorSections} section${customColorSections > 1 ? 's' : ''})`,
      amount: colorFee,
    });
  }

  const totalElements = totalLogos + totalTexts;
  if (customizedSectionsCount > 1) {
    customizationCost += rules.multiLocationPrintSetupFee;
    lineItems.push({
      code: 'MULTI_PANEL_PRINT_PREP',
      label: `Multi-Panel Graphic Pre-Press (${customizedSectionsCount} panels)`,
      amount: rules.multiLocationPrintSetupFee,
    });
  }

  const extraArtworkCount = Math.max(0, totalElements - 2);
  if (extraArtworkCount > 0) {
    const extraArtFee = extraArtworkCount * rules.perAdditionalArtworkFee;
    customizationCost += extraArtFee;
    lineItems.push({
      code: 'ADDITIONAL_ARTWORK_PLACEMENTS',
      label: `Extended Artwork Placements (${extraArtworkCount} extra element${extraArtworkCount > 1 ? 's' : ''})`,
      amount: extraArtFee,
    });
  }

  const hasDoubleSidedWalls =
    payload.sideWallOption.includes('double') || payload.halfWallOption.includes('double');
  const hasWallElements = (['frontWall', 'leftWall', 'rightWall', 'halfWalls'] as SectionId[]).some(
    (s) =>
      isSectionActive(s, payload.sideWallOption, payload.halfWallOption) &&
      (payload.sections?.[s]?.elements?.length ?? 0) > 0
  );

  if (hasDoubleSidedWalls && hasWallElements) {
    customizationCost += rules.doubleSidedArtworkMultiplierFee;
    lineItems.push({
      code: 'DOUBLE_SIDED_GRAPHIC_PROOFING',
      label: 'Double-Sided Wall Graphic Proofing & Bleed Setup',
      amount: rules.doubleSidedArtworkMultiplierFee,
    });
  }

  const frameCost = frameRule.delta;
  const sideWallCost = sideWallRule.price;
  const halfWallCost = halfWallRule.price;
  const variantCosts = frameCost + sideWallCost + halfWallCost;
  const totalPrice = Math.max(0, catalog.basePrice + variantCosts + customizationCost);

  return {
    basePrice: catalog.basePrice,
    frameCost,
    sideWallCost,
    halfWallCost,
    variantCosts,
    customizationCost,
    totalPrice,
    currency: catalog.currency,
    lineItems,
  };
}
