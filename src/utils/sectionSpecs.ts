import type { FrameOption, HalfWallOption, SectionId, SideWallOption, TentModelKey } from '../types/configurator';

export interface SectionSpec {
  id: SectionId;
  label: string;
  shortLabel: string;
  description: string;
  canvasWidth: number;
  canvasHeight: number;
  /** Optional horizontal guide line (normalized 0..1) e.g. valance boundary on roof */
  guideLineY?: number;
  guideLabel?: string;
}

export const SECTION_SPECS: Record<SectionId, SectionSpec> = {
  roof: {
    id: 'roof',
    label: 'Roof & Valance',
    shortLabel: 'Roof',
    description: 'Sloped canopy peak (top) & front valance banner (bottom strip)',
    canvasWidth: 760,
    canvasHeight: 440,
    guideLineY: 0.78,
    guideLabel: 'Front Valance Fold Line',
  },
  frontWall: {
    id: 'frontWall',
    label: 'Back Wall (Main)',
    shortLabel: 'Back Wall',
    description: 'Full-height main backdrop wall behind booth',
    canvasWidth: 760,
    canvasHeight: 440,
  },
  leftWall: {
    id: 'leftWall',
    label: 'Left Side Wall',
    shortLabel: 'Left Wall',
    description: 'Full-height left enclosure panel',
    canvasWidth: 760,
    canvasHeight: 440,
  },
  rightWall: {
    id: 'rightWall',
    label: 'Right Side Wall',
    shortLabel: 'Right Wall',
    description: 'Full-height right enclosure panel',
    canvasWidth: 760,
    canvasHeight: 440,
  },
  halfWalls: {
    id: 'halfWalls',
    label: 'Half Walls (Set of 2)',
    shortLabel: 'Half Walls',
    description: 'Waist-height branded side counter rails (applied to both half walls)',
    canvasWidth: 760,
    canvasHeight: 260,
  },
};

export const SECTION_ORDER: SectionId[] = [
  'roof',
  'frontWall',
  'leftWall',
  'rightWall',
  'halfWalls',
];

export const FRAME_OPTIONS: Array<{
  id: FrameOption;
  label: string;
  subtitle: string;
  badge?: string;
}> = [
  {
    id: 'with-frame',
    label: 'Canopy with Frame',
    subtitle: '600D printed top + 40mm hex aluminum frame, roller bag, ropes & stakes',
    badge: 'Popular',
  },
  {
    id: 'canopy-only',
    label: 'Canopy Only (No Frame)',
    subtitle: 'Replacement printed 10x10 canopy top for existing standard frames',
  },
  {
    id: 'light-up-frame',
    label: 'Canopy with Light-Up Frame',
    subtitle: '40mm hex frame with integrated perimeter LED truss illumination',
    badge: 'LED',
  },
];

export const SIDE_WALL_OPTIONS: Array<{
  id: SideWallOption;
  label: string;
  subtitle: string;
}> = [
  { id: 'no-walls', label: 'No Side Walls', subtitle: 'Open 360° walk-through canopy' },
  { id: '1-wall-single', label: '1 Wall — Single-Sided Print', subtitle: 'Full back wall, interior solid' },
  { id: '3-walls-single', label: '3 Walls — Single-Sided Print', subtitle: 'Back, left & right walls' },
  { id: '1-wall-double', label: '1 Wall — Double-Sided Print', subtitle: 'Back wall printed inside & out' },
  { id: '3-walls-double', label: '3 Walls — Double-Sided Print', subtitle: '3 full walls printed inside & out' },
];

export const HALF_WALL_OPTIONS: Array<{
  id: HalfWallOption;
  label: string;
  subtitle: string;
}> = [
  { id: 'none', label: 'None', subtitle: 'No half-wall rails' },
  { id: 'set-of-2-single', label: 'Set of 2 — Single-Sided Print', subtitle: 'Left & right half-wall banners' },
  { id: 'set-of-2-double', label: 'Set of 2 — Double-Sided Print', subtitle: 'Printed on interior & exterior' },
];

export const COLOR_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Pure White', hex: '#FFFFFF' },
  { name: 'Charcoal Black', hex: '#18181B' },
  { name: 'Royal Blue', hex: '#1D4ED8' },
  { name: 'Navy Blue', hex: '#1E3A8A' },
  { name: 'Crimson Red', hex: '#DC2626' },
  { name: 'Forest Green', hex: '#15803D' },
  { name: 'Safety Orange', hex: '#EA580C' },
  { name: 'Amber Gold', hex: '#CA8A04' },
  { name: 'Cool Slate', hex: '#475569' },
  { name: 'Deep Teal', hex: '#0F766E' },
];

export const FONT_OPTIONS: Array<{ label: string; value: string }> = [
  { label: 'Inter (Modern Sans)', value: 'Inter' },
  { label: 'Montserrat (Bold Display)', value: 'Montserrat' },
  { label: 'Bebas Neue (Condensed)', value: 'Bebas Neue' },
  { label: 'Playfair Display (Serif)', value: 'Playfair Display' },
  { label: 'Roboto Mono (Tech)', value: 'Roboto Mono' },
];

export const TENT_MODEL_VARIANTS: Record<
  TentModelKey,
  { key: TentModelKey; label: string; url: string; description: string }
> = {
  'tent-8x8': {
    key: 'tent-8x8',
    label: 'Pro Canopy (Tent 8x8)',
    url: '/models/Tent_8_8.glb',
    description: 'High-peak canopy geometry with detailed scissor truss',
  },
  'tent-65x65': {
    key: 'tent-65x65',
    label: 'Compact Truss (Tent 6.5x6.5)',
    url: '/models/Tent 6.5_6.5.glb',
    description: 'Mid-profile commercial canopy geometry',
  },
  'tent-5x5': {
    key: 'tent-5x5',
    label: 'Classic Peak (Tent 5x5)',
    url: '/models/Tent_5_5.glb',
    description: 'High-density fabric mesh with stepped valance',
  },
};
