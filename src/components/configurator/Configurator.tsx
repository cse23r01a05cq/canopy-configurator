import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  Layers,
  PenTool,
  RotateCcw,
  ShoppingCart,
  Sliders,
  Sparkles,
  Undo2,
  Code2,
  X,
  Copy,
  Check,
} from 'lucide-react';
import { isSectionEnabled, useConfiguratorStore } from '../../store/configuratorStore';
import { SECTION_ORDER, SECTION_SPECS } from '../../utils/sectionSpecs';
import { Scene } from '../preview/Scene';
import { CanvasEditor } from '../editor/CanvasEditor';
import { ProductOptions } from './ProductOptions';
import { ColorPicker } from './ColorPicker';
import { LogoUploader } from './LogoUploader';
import { TextEditor } from './TextEditor';
import { PositionControls } from './PositionControls';
import { PriceSummary } from '../common/PriceSummary';
import { Cart } from '../common/Cart';

interface ConfiguratorProps {
  isEmbedded?: boolean;
}

type StageViewMode = 'split' | '3d' | '2d';
type SidebarTab = 'hardware' | 'design';

export const Configurator: React.FC<ConfiguratorProps> = ({ isEmbedded = false }) => {
  const [stageMode, setStageMode] = useState<StageViewMode>('split');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('hardware');
  const [showEmbedModal, setShowEmbedModal] = useState(false);
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  const get3DSnapshotRef = useRef<() => string | null>(() => null);
  const get2DSnapshotRef = useRef<() => string | null>(() => null);

  const activeSection = useConfiguratorStore((s) => s.activeSection);
  const sideWallOption = useConfiguratorStore((s) => s.sideWallOption);
  const halfWallOption = useConfiguratorStore((s) => s.halfWallOption);
  const sections = useConfiguratorStore((s) => s.sections);
  const cartItems = useConfiguratorStore((s) => s.cartItems);
  const historyLength = useConfiguratorStore((s) => s.history.length);

  const setActiveSection = useConfiguratorStore((s) => s.setActiveSection);
  const setCartOpen = useConfiguratorStore((s) => s.setCartOpen);
  const undo = useConfiguratorStore((s) => s.undo);
  const resetSection = useConfiguratorStore((s) => s.resetSection);
  const resetConfiguration = useConfiguratorStore((s) => s.resetConfiguration);
  const refreshPricing = useConfiguratorStore((s) => s.refreshPricing);
  const loadCart = useConfiguratorStore((s) => s.loadCart);

  useEffect(() => {
    void refreshPricing();
    void loadCart();
  }, [refreshPricing, loadCart]);

  const register3DGetter = useCallback((fn: () => string | null) => {
    get3DSnapshotRef.current = fn;
  }, []);

  const register2DGetter = useCallback((fn: () => string | null) => {
    get2DSnapshotRef.current = fn;
  }, []);

  const enabledSections = SECTION_ORDER.filter((secId) =>
    isSectionEnabled(secId, sideWallOption, halfWallOption)
  );

  const embedOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com';
  const embedSnippet = `<iframe\n  src="${embedOrigin}/?embed=true"\n  title="10x10 Custom Logo Canopy Tent Configurator"\n  width="100%"\n  height="860"\n  style="border: 1px solid #e2e8f0; border-radius: 16px;"\n  loading="lazy"\n></iframe>`;

  const handleCopyEmbed = () => {
    void navigator.clipboard?.writeText(embedSnippet);
    setCopiedEmbed(true);
    setTimeout(() => setCopiedEmbed(false), 1800);
  };

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-900 flex flex-col ${isEmbedded ? 'p-2 sm:p-4' : ''}`}>
      {/* Header (omitted in iframe embed mode for seamless parent-page integration) */}
      {!isEmbedded && (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <a href="/" className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-extrabold text-sm tracking-tight">
                  MVP
                </div>
                <div>
                  <span className="font-bold text-sm tracking-tight text-slate-900 block leading-none">
                    MVP VISUALS
                  </span>
                  <span className="text-[11px] text-slate-500">Custom Canopy Studio</span>
                </div>
              </a>

              <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-slate-600">
                <span className="text-slate-900 font-semibold border-b-2 border-slate-900 py-5">
                  10x10 Canopy Tents
                </span>
                <span className="text-slate-400">600D Dye-Sublimation</span>
                <span className="text-slate-400">2-Day Turnaround</span>
              </nav>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setShowEmbedModal(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
              >
                <Code2 className="w-3.5 h-3.5" />
                Embed Iframe
              </button>

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors shadow-sm"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Cart</span>
                {cartItems.length > 0 && (
                  <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-blue-500 text-white text-[11px] font-bold">
                    {cartItems.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        {/* Product Title & Quick Actions Strip */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-4 sm:px-6 py-4 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900">
                10x10 Logo Canopy Tent
              </h1>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                Starting at $849
              </span>
              {isEmbedded && (
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-medium ml-1"
                >
                  <ShoppingCart className="w-3.5 h-3.5" /> Cart ({cartItems.length})
                </button>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Custom 10x10 canopy tent with company logo, 600D dye-sublimation printing, and lifetime
              frame warranty. No minimums or setup fees.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={historyLength === 0}
              onClick={undo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-medium text-slate-700 transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={resetConfiguration}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All
            </button>
          </div>
        </div>

        {/* Configurator Two-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Central 3D + 2D Stage */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            {/* Stage Mode & Section Tabs Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Editable Tent Section Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {enabledSections.map((secId) => {
                  const sec = sections[secId];
                  const isActive = activeSection === secId;
                  const count = sec.elements.length;
                  return (
                    <button
                      key={secId}
                      type="button"
                      onClick={() => {
                        setActiveSection(secId);
                        setSidebarTab('design');
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: sec.color }}
                      />
                      <span>{SECTION_SPECS[secId].shortLabel}</span>
                      {count > 0 && (
                        <span
                          className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                            isActive ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* View Mode Toggle */}
              <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl shrink-0 self-start sm:self-auto">
                {(
                  [
                    { id: 'split', label: '3D + 2D', icon: Layers },
                    { id: '3d', label: '3D Only', icon: Box },
                    { id: '2d', label: '2D Editor', icon: PenTool },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  const active = stageMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setStageMode(m.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3D Interactive Viewer */}
            {(stageMode === 'split' || stageMode === '3d') && (
              <Scene onRegister3DSnapshotGetter={register3DGetter} />
            )}

            {/* Synchronized 2D Fabric.js Editor */}
            {(stageMode === 'split' || stageMode === '2d') && (
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <PenTool className="w-4 h-4 text-blue-600" />
                      2D Panel Artwork Editor — {SECTION_SPECS[activeSection].label}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {SECTION_SPECS[activeSection].description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => resetSection(activeSection)}
                    className="self-start sm:self-auto text-xs font-medium text-slate-600 hover:text-red-600 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-red-200 hover:bg-red-50 transition-colors"
                  >
                    Clear {SECTION_SPECS[activeSection].shortLabel}
                  </button>
                </div>

                <CanvasEditor onRegisterSnapshotGetter={register2DGetter} />
              </div>
            )}
          </div>

          {/* Right Customization Sidebar & Price Summary */}
          <aside className="lg:col-span-5 xl:col-span-4 space-y-4 lg:sticky lg:top-20">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Sidebar Tab Switcher */}
              <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => setSidebarTab('hardware')}
                  className={`flex items-center justify-center gap-2 py-3 text-xs font-semibold border-b-2 transition-colors ${
                    sidebarTab === 'hardware'
                      ? 'border-slate-900 text-slate-900 bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  Frame &amp; Walls
                </button>
                <button
                  type="button"
                  onClick={() => setSidebarTab('design')}
                  className={`flex items-center justify-center gap-2 py-3 text-xs font-semibold border-b-2 transition-colors ${
                    sidebarTab === 'design'
                      ? 'border-slate-900 text-slate-900 bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Colors, Logo &amp; Text
                </button>
              </div>

              <div className="p-4 sm:p-5 max-h-[640px] overflow-y-auto">
                {sidebarTab === 'hardware' ? (
                  <ProductOptions />
                ) : (
                  <div className="space-y-5">
                    {/* Active Section Quick Selector inside Design Tab */}
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                        Editing Panel
                      </label>
                      <select
                        value={activeSection}
                        onChange={(e) => setActiveSection(e.target.value as typeof activeSection)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
                      >
                        {enabledSections.map((secId) => (
                          <option key={secId} value={secId}>
                            {SECTION_SPECS[secId].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <ColorPicker />
                    <LogoUploader />
                    <TextEditor />
                    <PositionControls />
                  </div>
                )}
              </div>
            </div>

            {/* Dynamic Pricing & Actions Card */}
            <PriceSummary
              get3DSnapshot={() => get3DSnapshotRef.current()}
              get2DSnapshot={() => get2DSnapshotRef.current()}
            />
          </aside>
        </div>
      </main>

      {/* Mock Shopify Cart Drawer */}
      <Cart />

      {/* Iframe Embed Snippet Modal */}
      {showEmbedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Embed Configurator via Iframe</h3>
              <button
                type="button"
                onClick={() => setShowEmbedModal(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Use the snippet below to embed this configurator on Shopify product pages or external
              websites. Adding <code className="bg-slate-100 px-1 rounded">?embed=true</code> removes
              the standalone storefront header for seamless parent-page framing.
            </p>
            <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-mono overflow-x-auto">
              {embedSnippet}
            </pre>
            <div className="flex items-center justify-end gap-2">
              <a
                href="/?embed=true"
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Preview Embed Route
              </a>
              <button
                type="button"
                onClick={handleCopyEmbed}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                {copiedEmbed ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedEmbed ? 'Copied' : 'Copy HTML'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
