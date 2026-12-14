import React from 'react';
import { Move, Trash2, Crosshair, Image as ImageIcon, Type } from 'lucide-react';
import { useConfiguratorStore } from '../../store/configuratorStore';

export const PositionControls: React.FC = () => {
  const activeSection = useConfiguratorStore((s) => s.activeSection);
  const elements = useConfiguratorStore((s) => s.sections[s.activeSection].elements);
  const selectedElementId = useConfiguratorStore((s) => s.selectedElementId);
  const setSelectedElementId = useConfiguratorStore((s) => s.setSelectedElementId);
  const updateElement = useConfiguratorStore((s) => s.updateElement);
  const deleteElement = useConfiguratorStore((s) => s.deleteElement);

  const selected = elements.find((e) => e.id === selectedElementId) ?? null;

  return (
    <div className="space-y-3 pt-3 border-t border-slate-200">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Move className="w-4 h-4 text-slate-600" />
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Layers &amp; Positioning ({elements.length})
          </h4>
        </div>
      </div>

      {/* Element List */}
      {elements.length === 0 ? (
        <p className="text-xs text-slate-400 italic py-1">
          No logos or text on this panel yet. Upload a logo or add text above.
        </p>
      ) : (
        <div className="space-y-1 max-h-32 overflow-y-auto pr-0.5">
          {elements.map((el) => {
            const isSel = el.id === selectedElementId;
            return (
              <div
                key={el.id}
                onClick={() => setSelectedElementId(el.id)}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                  isSel
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {el.type === 'image' ? (
                    <ImageIcon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                  ) : (
                    <Type className="w-3.5 h-3.5 shrink-0 opacity-80" />
                  )}
                  <span className="truncate font-medium">
                    {el.type === 'image' ? el.fileName : el.text}
                  </span>
                </div>
                <button
                  type="button"
                  title="Delete layer"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteElement(activeSection, el.id);
                  }}
                  className={`p-1 rounded hover:bg-red-500/20 ${
                    isSel ? 'text-slate-200 hover:text-white' : 'text-slate-400 hover:text-red-600'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Fine Position / Scale / Rotation Controls for Selected Element */}
      {selected && (
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-700 uppercase tracking-wide">
              Transform Controls
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  updateElement(
                    activeSection,
                    selected.id,
                    { x: 0.5, y: activeSection === 'roof' ? 0.5 : 0.5, angle: 0 },
                    true
                  )
                }
                className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-200 hover:bg-slate-100 text-slate-700"
              >
                <Crosshair className="w-3 h-3" /> Center
              </button>
              {activeSection === 'roof' && (
                <button
                  type="button"
                  onClick={() =>
                    updateElement(activeSection, selected.id, { x: 0.5, y: 0.89 }, true)
                  }
                  className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-slate-200 hover:bg-slate-100 text-slate-700"
                >
                  Snap Valance
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="flex justify-between text-[11px] text-slate-500 mb-0.5">
                <span>X Pos</span>
                <span className="font-mono">{Math.round(selected.x * 100)}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                value={Math.round(selected.x * 100)}
                onChange={(e) =>
                  updateElement(activeSection, selected.id, { x: Number(e.target.value) / 100 })
                }
                className="w-full accent-slate-900"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-500 mb-0.5">
                <span>Y Pos</span>
                <span className="font-mono">{Math.round(selected.y * 100)}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={95}
                value={Math.round(selected.y * 100)}
                onChange={(e) =>
                  updateElement(activeSection, selected.id, { y: Number(e.target.value) / 100 })
                }
                className="w-full accent-slate-900"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-500 mb-0.5">
                <span>Size Scale</span>
                <span className="font-mono">{Math.round(selected.scaleX * 100)}%</span>
              </div>
              <input
                type="range"
                min={25}
                max={250}
                value={Math.round(selected.scaleX * 100)}
                onChange={(e) => {
                  const s = Number(e.target.value) / 100;
                  updateElement(activeSection, selected.id, { scaleX: s, scaleY: s });
                }}
                className="w-full accent-slate-900"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-slate-500 mb-0.5">
                <span>Rotation</span>
                <span className="font-mono">{Math.round(selected.angle)}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                value={Math.round(selected.angle)}
                onChange={(e) =>
                  updateElement(activeSection, selected.id, { angle: Number(e.target.value) })
                }
                className="w-full accent-slate-900"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => deleteElement(activeSection, selected.id)}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-medium text-red-700 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Remove Selected Element
          </button>
        </div>
      )}
    </div>
  );
};
