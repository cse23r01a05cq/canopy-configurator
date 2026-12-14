import React from 'react';
import { Palette } from 'lucide-react';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { COLOR_SWATCHES, SECTION_SPECS } from '../../utils/sectionSpecs';

export const ColorPicker: React.FC = () => {
  const activeSection = useConfiguratorStore((s) => s.activeSection);
  const sectionColor = useConfiguratorStore((s) => s.sections[s.activeSection].color);
  const mirrorRoofToAllSides = useConfiguratorStore((s) => s.mirrorRoofToAllSides);
  const setSectionColor = useConfiguratorStore((s) => s.setSectionColor);
  const setMirrorRoofToAllSides = useConfiguratorStore((s) => s.setMirrorRoofToAllSides);

  const spec = SECTION_SPECS[activeSection];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Palette className="w-4 h-4 text-slate-600" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            {spec.shortLabel} Fabric Color
          </h4>
        </div>
        <span className="text-xs font-mono text-slate-500 uppercase">{sectionColor}</span>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {COLOR_SWATCHES.map((swatch) => {
          const isSelected = sectionColor.toUpperCase() === swatch.hex.toUpperCase();
          return (
            <button
              key={swatch.hex}
              type="button"
              title={`${swatch.name} (${swatch.hex})`}
              onClick={() => setSectionColor(activeSection, swatch.hex)}
              className={`group relative h-8 rounded-lg border transition-all ${
                isSelected
                  ? 'ring-2 ring-slate-900 ring-offset-2 border-slate-900 scale-[1.03]'
                  : 'border-slate-300 hover:scale-105'
              }`}
              style={{ backgroundColor: swatch.hex }}
              aria-label={`Select ${swatch.name}`}
            />
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <label className="text-xs text-slate-600 font-medium" htmlFor="custom-hex-color">
          Custom Dye-Sub Hex:
        </label>
        <div className="flex items-center gap-2">
          <input
            id="custom-hex-color"
            type="color"
            value={sectionColor}
            onChange={(e) => setSectionColor(activeSection, e.target.value.toUpperCase())}
            className="w-8 h-7 rounded cursor-pointer border border-slate-300 bg-white p-0.5"
          />
          <input
            type="text"
            value={sectionColor}
            maxLength={7}
            onChange={(e) => {
              const val = e.target.value;
              if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) {
                setSectionColor(activeSection, val.toUpperCase());
              }
            }}
            className="w-20 px-2 py-1 text-xs font-mono border border-slate-200 rounded-lg focus:border-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {activeSection === 'roof' && (
        <label className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 cursor-pointer">
          <span className="text-xs text-slate-600">Mirror roof artwork to all 4 sides</span>
          <input
            type="checkbox"
            checked={mirrorRoofToAllSides}
            onChange={(e) => setMirrorRoofToAllSides(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
          />
        </label>
      )}
    </div>
  );
};
