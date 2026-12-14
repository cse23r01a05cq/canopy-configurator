import React from 'react';
import { Check, Lightbulb, Layers, ShieldCheck } from 'lucide-react';
import { useConfiguratorStore } from '../../store/configuratorStore';
import {
  FRAME_OPTIONS,
  HALF_WALL_OPTIONS,
  SIDE_WALL_OPTIONS,
  TENT_MODEL_VARIANTS,
} from '../../utils/sectionSpecs';
import type { TentModelKey } from '../../types/configurator';

export const ProductOptions: React.FC = () => {
  const frameOption = useConfiguratorStore((s) => s.frameOption);
  const sideWallOption = useConfiguratorStore((s) => s.sideWallOption);
  const halfWallOption = useConfiguratorStore((s) => s.halfWallOption);
  const modelKey = useConfiguratorStore((s) => s.modelKey);
  const setFrameOption = useConfiguratorStore((s) => s.setFrameOption);
  const setSideWallOption = useConfiguratorStore((s) => s.setSideWallOption);
  const setHalfWallOption = useConfiguratorStore((s) => s.setHalfWallOption);
  const setModelKey = useConfiguratorStore((s) => s.setModelKey);

  return (
    <div className="space-y-6">
      {/* A. Product / Frame */}
      <section>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            A. Product &amp; Frame Kit
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
            <ShieldCheck className="w-3 h-3" /> Lifetime Frame Warranty
          </span>
        </div>
        <div className="space-y-2">
          {FRAME_OPTIONS.map((opt) => {
            const active = frameOption === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFrameOption(opt.id)}
                className={`w-full text-left p-3 rounded-xl border transition-all flex items-start justify-between gap-3 ${
                  active
                    ? 'border-slate-900 bg-slate-900/[0.03] ring-1 ring-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{opt.label}</span>
                    {opt.badge && (
                      <span
                        className={`inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                          opt.id === 'light-up-frame'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {opt.id === 'light-up-frame' && <Lightbulb className="w-2.5 h-2.5" />}
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{opt.subtitle}</p>
                </div>
                <span
                  className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                    active
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {active && <Check className="w-3 h-3" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* B. Side Walls */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
          B. Full Side Walls
        </h3>
        <div className="space-y-1.5">
          {SIDE_WALL_OPTIONS.map((opt) => {
            const active = sideWallOption === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSideWallOption(opt.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                  active
                    ? 'border-slate-900 bg-slate-900/[0.03] ring-1 ring-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="text-xs sm:text-sm font-medium text-slate-900">{opt.label}</div>
                  <div className="text-[11px] text-slate-500">{opt.subtitle}</div>
                </div>
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                    active ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-300'
                  }`}
                >
                  {active && <Check className="w-2.5 h-2.5" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* C. Half Walls */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
          C. Half Walls
        </h3>
        <div className="space-y-1.5">
          {HALF_WALL_OPTIONS.map((opt) => {
            const active = halfWallOption === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setHalfWallOption(opt.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                  active
                    ? 'border-slate-900 bg-slate-900/[0.03] ring-1 ring-slate-900'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="text-xs sm:text-sm font-medium text-slate-900">{opt.label}</div>
                  <div className="text-[11px] text-slate-500">{opt.subtitle}</div>
                </div>
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                    active ? 'bg-slate-900 border-slate-900 text-white' : 'border-slate-300'
                  }`}
                >
                  {active && <Check className="w-2.5 h-2.5" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Supplied GLB Mesh Variant Selector */}
      <section className="pt-3 border-t border-slate-200">
        <div className="flex items-center gap-1.5 mb-2">
          <Layers className="w-3.5 h-3.5 text-slate-500" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            3D Canopy Model Variant
          </h3>
        </div>
        <select
          aria-label="3D Canopy Model Variant"
          value={modelKey}
          onChange={(e) => setModelKey(e.target.value as TentModelKey)}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
        >
          {Object.values(TENT_MODEL_VARIANTS).map((variant) => (
            <option key={variant.key} value={variant.key}>
              {variant.label}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-slate-500 mt-1">
          {TENT_MODEL_VARIANTS[modelKey].description}
        </p>
      </section>
    </div>
  );
};
