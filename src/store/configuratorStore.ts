import { create } from 'zustand';
import type {
  CanvasElement,
  CustomizationSummaryItem,
  FrameOption,
  HalfWallOption,
  ImageCanvasElement,
  MockCartItem,
  PricingBreakdown,
  ProductConfiguration,
  SectionConfig,
  SectionId,
  SideWallOption,
  TentModelKey,
  TextCanvasElement,
  UploadedAssetRef,
} from '../types/configurator';
import { SECTION_ORDER, SECTION_SPECS } from '../utils/sectionSpecs';
import { fetchCalculatedPricing } from '../services/pricingService';
import {
  addToMockShopifyCart,
  fetchMockShopifyCart,
  removeMockCartItem,
} from '../services/shopifyService';

function createConfigId(): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `CFG-${new Date().getFullYear().toString().slice(-2)}${rand}`;
}

function createInitialSections(): Record<SectionId, SectionConfig> {
  return {
    roof: { id: 'roof', label: SECTION_SPECS.roof.label, color: '#FFFFFF', elements: [] },
    frontWall: {
      id: 'frontWall',
      label: SECTION_SPECS.frontWall.label,
      color: '#FFFFFF',
      elements: [],
    },
    leftWall: { id: 'leftWall', label: SECTION_SPECS.leftWall.label, color: '#FFFFFF', elements: [] },
    rightWall: {
      id: 'rightWall',
      label: SECTION_SPECS.rightWall.label,
      color: '#FFFFFF',
      elements: [],
    },
    halfWalls: {
      id: 'halfWalls',
      label: SECTION_SPECS.halfWalls.label,
      color: '#FFFFFF',
      elements: [],
    },
  };
}

export function isSectionEnabled(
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

function buildCustomizationSummary(
  sections: Record<SectionId, SectionConfig>,
  sideWallOption: SideWallOption,
  halfWallOption: HalfWallOption
): CustomizationSummaryItem[] {
  const items: CustomizationSummaryItem[] = [];
  for (const secId of SECTION_ORDER) {
    if (!isSectionEnabled(secId, sideWallOption, halfWallOption)) continue;
    const sec = sections[secId];
    const logos = sec.elements.filter((e): e is ImageCanvasElement => e.type === 'image');
    const texts = sec.elements.filter((e): e is TextCanvasElement => e.type === 'text');
    items.push({
      sectionId: secId,
      sectionLabel: sec.label,
      color: sec.color,
      logoCount: logos.length,
      textCount: texts.length,
      logoFiles: logos.map((l) => l.fileName),
      texts: texts.map((t) => ({
        text: t.text,
        color: t.fill,
        fontSize: Math.round(t.fontSize * t.scaleY),
        fontFamily: t.fontFamily,
        xPercent: Math.round(t.x * 100),
        yPercent: Math.round(t.y * 100),
      })),
    });
  }
  return items;
}

interface HistorySnapshot {
  sections: Record<SectionId, SectionConfig>;
  frameOption: FrameOption;
  sideWallOption: SideWallOption;
  halfWallOption: HalfWallOption;
}

interface ConfiguratorState {
  configurationId: string;
  productId: string;
  productName: string;
  modelKey: TentModelKey;
  frameOption: FrameOption;
  sideWallOption: SideWallOption;
  halfWallOption: HalfWallOption;
  mirrorRoofToAllSides: boolean;
  sections: Record<SectionId, SectionConfig>;
  customizations: CustomizationSummaryItem[];
  pricing: PricingBreakdown;

  // Editor & UI state
  activeSection: SectionId;
  selectedElementId: string | null;
  cameraResetTick: number;
  isPricingLoading: boolean;
  pricingError: string | null;
  cartItems: MockCartItem[];
  isCartOpen: boolean;
  isCartLoading: boolean;
  cartError: string | null;
  lastCartNotice: string | null;
  history: HistorySnapshot[];

  // Actions
  setModelKey: (key: TentModelKey) => void;
  setFrameOption: (opt: FrameOption) => void;
  setSideWallOption: (opt: SideWallOption) => void;
  setHalfWallOption: (opt: HalfWallOption) => void;
  setMirrorRoofToAllSides: (mirror: boolean) => void;
  setActiveSection: (sectionId: SectionId) => void;
  setSelectedElementId: (elementId: string | null) => void;
  setSectionColor: (sectionId: SectionId, color: string) => void;
  addElement: (sectionId: SectionId, element: CanvasElement) => void;
  updateElement: (
    sectionId: SectionId,
    elementId: string,
    patch: Partial<CanvasElement>,
    pushHistory?: boolean
  ) => void;
  deleteElement: (sectionId: SectionId, elementId: string) => void;
  undo: () => void;
  resetSection: (sectionId: SectionId) => void;
  resetConfiguration: () => void;
  triggerCameraReset: () => void;
  refreshPricing: () => Promise<void>;
  setCartOpen: (open: boolean) => void;
  loadCart: () => Promise<void>;
  addToCart: () => Promise<MockCartItem | null>;
  removeCartItem: (cartItemId: string) => Promise<void>;
  getSerializableConfiguration: () => ProductConfiguration;
}

const INITIAL_PRICING: PricingBreakdown = {
  basePrice: 849,
  frameCost: 0,
  sideWallCost: 0,
  halfWallCost: 0,
  variantCosts: 0,
  customizationCost: 0,
  totalPrice: 849,
  currency: 'USD',
  lineItems: [
    { code: 'BASE_CANOPY_10X10', label: '10x10 Logo Canopy Tent (Base Kit)', amount: 849 },
  ],
};

let pricingAbortController: AbortController | null = null;

function cloneSections(sections: Record<SectionId, SectionConfig>): Record<SectionId, SectionConfig> {
  return JSON.parse(JSON.stringify(sections)) as Record<SectionId, SectionConfig>;
}

export const useConfiguratorStore = create<ConfiguratorState>((set, get) => {
  const pushSnapshot = (): HistorySnapshot => {
    const s = get();
    return {
      sections: cloneSections(s.sections),
      frameOption: s.frameOption,
      sideWallOption: s.sideWallOption,
      halfWallOption: s.halfWallOption,
    };
  };

  const commitSections = (
    nextSections: Record<SectionId, SectionConfig>,
    recordHistory = true
  ) => {
    const s = get();
    const customizations = buildCustomizationSummary(
      nextSections,
      s.sideWallOption,
      s.halfWallOption
    );
    set({
      sections: nextSections,
      customizations,
      history: recordHistory ? [...s.history.slice(-19), pushSnapshot()] : s.history,
    });
    void get().refreshPricing();
  };

  return {
    configurationId: createConfigId(),
    productId: 'custom-canopy-10x10',
    productName: '10x10 Logo Canopy Tent',
    modelKey: 'tent-8x8',
    frameOption: 'with-frame',
    sideWallOption: 'no-walls',
    halfWallOption: 'none',
    mirrorRoofToAllSides: true,
    sections: createInitialSections(),
    customizations: [],
    pricing: INITIAL_PRICING,

    activeSection: 'roof',
    selectedElementId: null,
    cameraResetTick: 0,
    isPricingLoading: false,
    pricingError: null,
    cartItems: [],
    isCartOpen: false,
    isCartLoading: false,
    cartError: null,
    lastCartNotice: null,
    history: [],

    setModelKey: (modelKey) => set({ modelKey }),

    setFrameOption: (frameOption) => {
      const s = get();
      set({
        frameOption,
        history: [...s.history.slice(-19), pushSnapshot()],
      });
      void get().refreshPricing();
    },

    setSideWallOption: (sideWallOption) => {
      const s = get();
      let nextActive = s.activeSection;
      if (!isSectionEnabled(nextActive, sideWallOption, s.halfWallOption)) {
        nextActive = isSectionEnabled('frontWall', sideWallOption, s.halfWallOption)
          ? 'frontWall'
          : 'roof';
      }
      const customizations = buildCustomizationSummary(
        s.sections,
        sideWallOption,
        s.halfWallOption
      );
      set({
        sideWallOption,
        activeSection: nextActive,
        selectedElementId: nextActive === s.activeSection ? s.selectedElementId : null,
        customizations,
        history: [...s.history.slice(-19), pushSnapshot()],
      });
      void get().refreshPricing();
    },

    setHalfWallOption: (halfWallOption) => {
      const s = get();
      let nextActive = s.activeSection;
      if (!isSectionEnabled(nextActive, s.sideWallOption, halfWallOption)) {
        nextActive = 'roof';
      }
      const customizations = buildCustomizationSummary(
        s.sections,
        s.sideWallOption,
        halfWallOption
      );
      set({
        halfWallOption,
        activeSection: nextActive,
        selectedElementId: nextActive === s.activeSection ? s.selectedElementId : null,
        customizations,
        history: [...s.history.slice(-19), pushSnapshot()],
      });
      void get().refreshPricing();
    },

    setMirrorRoofToAllSides: (mirrorRoofToAllSides) => set({ mirrorRoofToAllSides }),

    setActiveSection: (activeSection) => set({ activeSection, selectedElementId: null }),

    setSelectedElementId: (selectedElementId) => set({ selectedElementId }),

    setSectionColor: (sectionId, color) => {
      const s = get();
      const next = cloneSections(s.sections);
      next[sectionId].color = color;
      commitSections(next, true);
    },

    addElement: (sectionId, element) => {
      const s = get();
      const next = cloneSections(s.sections);
      next[sectionId].elements.push(element);
      set({ selectedElementId: element.id });
      commitSections(next, true);
    },

    updateElement: (sectionId, elementId, patch, recordHistory = false) => {
      const s = get();
      const next = cloneSections(s.sections);
      const list = next[sectionId].elements;
      const idx = list.findIndex((e) => e.id === elementId);
      if (idx === -1) return;
      list[idx] = { ...list[idx], ...patch } as CanvasElement;
      const customizations = buildCustomizationSummary(next, s.sideWallOption, s.halfWallOption);
      set({
        sections: next,
        customizations,
        history: recordHistory ? [...s.history.slice(-19), pushSnapshot()] : s.history,
      });
    },

    deleteElement: (sectionId, elementId) => {
      const s = get();
      const next = cloneSections(s.sections);
      next[sectionId].elements = next[sectionId].elements.filter((e) => e.id !== elementId);
      if (s.selectedElementId === elementId) {
        set({ selectedElementId: null });
      }
      commitSections(next, true);
    },

    undo: () => {
      const s = get();
      if (s.history.length === 0) return;
      const prev = s.history[s.history.length - 1];
      const customizations = buildCustomizationSummary(
        prev.sections,
        prev.sideWallOption,
        prev.halfWallOption
      );
      set({
        sections: prev.sections,
        frameOption: prev.frameOption,
        sideWallOption: prev.sideWallOption,
        halfWallOption: prev.halfWallOption,
        customizations,
        selectedElementId: null,
        history: s.history.slice(0, -1),
      });
      void get().refreshPricing();
    },

    resetSection: (sectionId) => {
      const s = get();
      const next = cloneSections(s.sections);
      next[sectionId].color = '#FFFFFF';
      next[sectionId].elements = [];
      set({ selectedElementId: null });
      commitSections(next, true);
    },

    resetConfiguration: () => {
      const freshSections = createInitialSections();
      set({
        configurationId: createConfigId(),
        frameOption: 'with-frame',
        sideWallOption: 'no-walls',
        halfWallOption: 'none',
        mirrorRoofToAllSides: true,
        sections: freshSections,
        customizations: [],
        activeSection: 'roof',
        selectedElementId: null,
        history: [],
        cameraResetTick: get().cameraResetTick + 1,
      });
      void get().refreshPricing();
    },

    triggerCameraReset: () => set((s) => ({ cameraResetTick: s.cameraResetTick + 1 })),

    refreshPricing: async () => {
      const s = get();
      if (pricingAbortController) pricingAbortController.abort();
      pricingAbortController = new AbortController();

      set({ isPricingLoading: true, pricingError: null });
      try {
        const pricing = await fetchCalculatedPricing(
          {
            productId: s.productId,
            frameOption: s.frameOption,
            sideWallOption: s.sideWallOption,
            halfWallOption: s.halfWallOption,
            sections: s.sections,
            customizations: s.customizations,
          },
          pricingAbortController.signal
        );
        set({ pricing, isPricingLoading: false, pricingError: null });
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        set({
          isPricingLoading: false,
          pricingError:
            err instanceof Error ? err.message : 'Unable to reach pricing API',
        });
      }
    },

    setCartOpen: (isCartOpen) => set({ isCartOpen }),

    loadCart: async () => {
      try {
        const cartItems = await fetchMockShopifyCart();
        set({ cartItems });
      } catch {
        // Ignore initial cart hydration error silently until user opens cart
      }
    },

    getSerializableConfiguration: (): ProductConfiguration => {
      const s = get();
      return {
        configurationId: s.configurationId,
        productId: s.productId,
        productName: s.productName,
        modelKey: s.modelKey,
        frameOption: s.frameOption,
        sideWallOption: s.sideWallOption,
        halfWallOption: s.halfWallOption,
        sections: s.sections,
        customizations: s.customizations,
        pricing: s.pricing,
        updatedAt: new Date().toISOString(),
      };
    },

    addToCart: async () => {
      const s = get();
      set({ isCartLoading: true, cartError: null, lastCartNotice: null });
      try {
        const configuration = s.getSerializableConfiguration();
        const uploadedAssets: UploadedAssetRef[] = [];
        for (const sec of Object.values(s.sections)) {
          if (!isSectionEnabled(sec.id, s.sideWallOption, s.halfWallOption)) continue;
          for (const el of sec.elements) {
            if (el.type === 'image') {
              uploadedAssets.push({
                sectionId: sec.id,
                elementId: el.id,
                fileName: el.fileName,
                mimeType: el.mimeType,
                fileSize: el.fileSize,
              });
            }
          }
        }

        const variantSku = `MVP-10X10-${s.frameOption}-${s.sideWallOption}-${s.halfWallOption}`.toUpperCase();
        const res = await addToMockShopifyCart({
          productId: s.productId,
          configurationId: s.configurationId,
          finalPrice: s.pricing.totalPrice,
          selectedVariant: {
            variantId: `gid://shopify/ProductVariant/${variantSku}`,
            title: `${s.frameOption} / ${s.sideWallOption} / ${s.halfWallOption}`,
            sku: variantSku,
            frameOption: s.frameOption,
            sideWallOption: s.sideWallOption,
            halfWallOption: s.halfWallOption,
          },
          configuration,
          uploadedAssets,
        });

        set((curr) => ({
          cartItems: [res.item, ...curr.cartItems],
          isCartLoading: false,
          isCartOpen: true,
          lastCartNotice: res.notice,
        }));
        return res.item;
      } catch (err) {
        set({
          isCartLoading: false,
          cartError: err instanceof Error ? err.message : 'Failed to add to cart',
        });
        return null;
      }
    },

    removeCartItem: async (cartItemId) => {
      try {
        const cartItems = await removeMockCartItem(cartItemId);
        set({ cartItems });
      } catch (err) {
        set({
          cartError: err instanceof Error ? err.message : 'Failed to remove item',
        });
      }
    },
  };
});
