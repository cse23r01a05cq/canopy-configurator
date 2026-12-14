import React, { useState } from 'react';
import { Type, Plus } from 'lucide-react';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { FONT_OPTIONS } from '../../utils/sectionSpecs';
import type { TextCanvasElement } from '../../types/configurator';

export const TextEditor: React.FC = () => {
  const activeSection = useConfiguratorStore((s) => s.activeSection);
  const selectedElementId = useConfiguratorStore((s) => s.selectedElementId);
  const elements = useConfiguratorStore((s) => s.sections[s.activeSection].elements);
  const addElement = useConfiguratorStore((s) => s.addElement);
  const updateElement = useConfiguratorStore((s) => s.updateElement);
  const refreshPricing = useConfiguratorStore((s) => s.refreshPricing);

  const selectedText = elements.find(
    (e): e is TextCanvasElement => e.id === selectedElementId && e.type === 'text'
  );

  const [draftText, setDraftText] = useState('YOUR BRAND NAME');
  const [draftColor, setDraftColor] = useState('#0F172A');
  const [draftFontSize, setDraftFontSize] = useState(38);
  const [draftFontFamily, setDraftFontFamily] = useState('Montserrat');

  const handleAddText = () => {
    const clean = draftText.trim() || 'CUSTOM CANOPY';
    const element: TextCanvasElement = {
      id: `txt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'text',
      text: clean,
      fill: draftColor,
      fontSize: draftFontSize,
      fontFamily: draftFontFamily,
      fontWeight: 'bold',
      textAlign: 'center',
      x: 0.5,
      y: activeSection === 'roof' ? 0.88 : 0.72,
      widthNorm: 0.4,
      heightNorm: 0.12,
      scaleX: 1,
      scaleY: 1,
      angle: 0,
      opacity: 1,
    };
    addElement(activeSection, element);
  };

  const activeTextValue = selectedText ? selectedText.text : draftText;
  const activeColorValue = selectedText ? selectedText.fill : draftColor;
  const activeFontSize = selectedText ? selectedText.fontSize : draftFontSize;
  const activeFontFamily = selectedText ? selectedText.fontFamily : draftFontFamily;

  const updateActiveOrDraft = (patch: Partial<TextCanvasElement>) => {
    if (selectedText) {
      updateElement(activeSection, selectedText.id, patch, true);
      void refreshPricing();
    } else {
      if (patch.text !== undefined) setDraftText(patch.text);
      if (patch.fill !== undefined) setDraftColor(patch.fill);
      if (patch.fontSize !== undefined) setDraftFontSize(patch.fontSize);
      if (patch.fontFamily !== undefined) setDraftFontFamily(patch.fontFamily);
    }
  };

  return (
    <div className="space-y-3 pt-3 border-t border-slate-200">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Type className="w-4 h-4 text-slate-600" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            {selectedText ? 'Edit Selected Text' : 'Add Custom Text'}
          </h4>
        </div>
        {selectedText && (
          <span className="text-[11px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
            Live Editing
          </span>
        )}
      </div>

      <div className="space-y-2">
        <input
          type="text"
          value={activeTextValue}
          onChange={(e) => updateActiveOrDraft({ text: e.target.value })}
          placeholder="Enter custom headline or tagline..."
          className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl bg-white focus:border-slate-900 focus:outline-none"
        />

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Font Family
            </label>
            <select
              value={activeFontFamily}
              onChange={(e) => updateActiveOrDraft({ fontFamily: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white focus:border-slate-900 focus:outline-none"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 mb-1">
              Text Color
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={activeColorValue}
                onChange={(e) => updateActiveOrDraft({ fill: e.target.value.toUpperCase() })}
                className="w-8 h-8 rounded-lg border border-slate-200 p-0.5 cursor-pointer bg-white"
              />
              <input
                type="text"
                value={activeColorValue}
                maxLength={7}
                onChange={(e) => {
                  if (/^#[0-9A-Fa-f]{0,6}$/.test(e.target.value)) {
                    updateActiveOrDraft({ fill: e.target.value.toUpperCase() });
                  }
                }}
                className="w-full px-2 py-1.5 text-xs font-mono border border-slate-200 rounded-lg focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-1">
            <span>Font Size</span>
            <span className="font-mono text-slate-700">{activeFontSize}px</span>
          </div>
          <input
            type="range"
            min={16}
            max={92}
            value={activeFontSize}
            onChange={(e) => updateActiveOrDraft({ fontSize: Number(e.target.value) })}
            className="w-full accent-slate-900"
          />
        </div>

        <button
          type="button"
          onClick={handleAddText}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Text to {activeSection === 'roof' ? 'Roof / Valance' : 'Active Panel'}
        </button>
      </div>
    </div>
  );
};
