export type FrameOption = 'with-frame' | 'canopy-only' | 'light-up-frame';

export type SideWallOption =
  | 'no-walls'
  | '1-wall-single'
  | '3-walls-single'
  | '1-wall-double'
  | '3-walls-double';

export type HalfWallOption = 'none' | 'set-of-2-single' | 'set-of-2-double';

export type TentModelKey = 'tent-8x8' | 'tent-65x65' | 'tent-5x5';

export type SectionId = 'roof' | 'frontWall' | 'leftWall' | 'rightWall' | 'halfWalls';

export interface CanvasElementBase {
  id: string;
  type: 'image' | 'text';
  /** Normalized center X position (0..1) relative to section canvas width */
  x: number;
  /** Normalized center Y position (0..1) relative to section canvas height */
  y: number;
  /** Normalized width at scale 1 relative to section canvas width */
  widthNorm: number;
  /** Normalized height at scale 1 relative to section canvas height */
  heightNorm: number;
  scaleX: number;
  scaleY: number;
  angle: number;
  opacity?: number;
}

export interface ImageCanvasElement extends CanvasElementBase {
  type: 'image';
  src: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

export interface TextCanvasElement extends CanvasElementBase {
  type: 'text';
  text: string;
  fill: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: 'normal' | 'bold';
  textAlign: 'left' | 'center' | 'right';
}

export type CanvasElement = ImageCanvasElement | TextCanvasElement;

export interface SectionConfig {
  id: SectionId;
  label: string;
  color: string;
  elements: CanvasElement[];
}

export interface CustomizationSummaryItem {
  sectionId: SectionId;
  sectionLabel: string;
  color: string;
  logoCount: number;
  textCount: number;
  logoFiles: string[];
  texts: Array<{
    text: string;
    color: string;
    fontSize: number;
    fontFamily: string;
    xPercent: number;
    yPercent: number;
  }>;
}

export interface PricingLineItem {
  code: string;
  label: string;
  amount: number;
}

export interface PricingBreakdown {
  basePrice: number;
  frameCost: number;
  sideWallCost: number;
  halfWallCost: number;
  variantCosts: number;
  customizationCost: number;
  totalPrice: number;
  currency: string;
  lineItems: PricingLineItem[];
}

export interface ProductConfiguration {
  configurationId: string;
  productId: string;
  productName: string;
  modelKey: TentModelKey;
  frameOption: FrameOption;
  sideWallOption: SideWallOption;
  halfWallOption: HalfWallOption;
  sections: Record<SectionId, SectionConfig>;
  customizations: CustomizationSummaryItem[];
  pricing: PricingBreakdown;
  updatedAt: string;
}

export interface PricingCalculateRequest {
  productId: string;
  frameOption: FrameOption;
  sideWallOption: SideWallOption;
  halfWallOption: HalfWallOption;
  sections: Record<SectionId, Pick<SectionConfig, 'id' | 'color' | 'elements'>>;
  customizations?: CustomizationSummaryItem[];
}

export interface UploadedAssetRef {
  sectionId: SectionId;
  elementId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}

export interface AddToCartRequest {
  productId: string;
  selectedVariant: {
    variantId: string;
    title: string;
    sku: string;
    frameOption: FrameOption;
    sideWallOption: SideWallOption;
    halfWallOption: HalfWallOption;
  };
  finalPrice: number;
  configurationId: string;
  configuration: ProductConfiguration;
  uploadedAssets: UploadedAssetRef[];
}

export interface MockCartItem {
  cartItemId: string;
  shopifyMockLineId: string;
  integrationMode: 'mock-shopify-storefront';
  productId: string;
  productName: string;
  configurationId: string;
  selectedVariant: AddToCartRequest['selectedVariant'];
  customizationSummary: {
    roofColor: string;
    activeWallColors: Record<string, string>;
    totalLogos: number;
    totalTexts: number;
    details: CustomizationSummaryItem[];
  };
  uploadedAssets: UploadedAssetRef[];
  finalPrice: number;
  currency: string;
  configuration: ProductConfiguration;
  addedAt: string;
}
