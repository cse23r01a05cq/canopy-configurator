import React, { useEffect, useRef, useState } from 'react';
import { Canvas as FabricCanvas, FabricImage, FabricObject, IText, Line, FabricText } from 'fabric';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { SECTION_SPECS } from '../../utils/sectionSpecs';
import type { CanvasElement, ImageCanvasElement, TextCanvasElement } from '../../types/configurator';

interface CanvasEditorProps {
  onRegisterSnapshotGetter?: (getter: () => string | null) => void;
}

type TaggedFabricObject = FabricObject & {
  elementId?: string;
  isGuide?: boolean;
  _baseScaleX?: number;
  _baseScaleY?: number;
};

export const CanvasEditor: React.FC<CanvasEditorProps> = ({ onRegisterSnapshotGetter }) => {
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<FabricCanvas | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isInteractingRef = useRef(false);
  const isSyncingFromStoreRef = useRef(false);

  const activeSection = useConfiguratorStore((s) => s.activeSection);
  const section = useConfiguratorStore((s) => s.sections[s.activeSection]);
  const selectedElementId = useConfiguratorStore((s) => s.selectedElementId);
  const setSelectedElementId = useConfiguratorStore((s) => s.setSelectedElementId);
  const deleteElement = useConfiguratorStore((s) => s.deleteElement);

  const [displayScale, setDisplayScale] = useState(1);
  const spec = SECTION_SPECS[activeSection];

  // Register 2D snapshot getter for PDF generation
  useEffect(() => {
    if (!onRegisterSnapshotGetter) return;
    onRegisterSnapshotGetter(() => {
      const fc = fabricRef.current;
      if (!fc) return null;
      const activeObj = fc.getActiveObject();
      if (activeObj) {
        fc.discardActiveObject();
        fc.renderAll();
      }
      const dataUrl = fc.toDataURL({ format: 'png', multiplier: 1.5 });
      if (activeObj) {
        fc.setActiveObject(activeObj);
        fc.renderAll();
      }
      return dataUrl;
    });
  }, [onRegisterSnapshotGetter]);

  // Responsive CSS scaling to fit container cleanly while preserving internal Fabric resolution
  useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return;
      const availableWidth = containerRef.current.clientWidth - 16;
      if (availableWidth > 0) {
        setDisplayScale(Math.min(1, availableWidth / spec.canvasWidth));
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [spec.canvasWidth]);

  // Initialize Fabric canvas once and re-bind per activeSection dimensions
  useEffect(() => {
    const el = canvasElRef.current;
    if (!el) return;

    const fc = new FabricCanvas(el, {
      width: spec.canvasWidth,
      height: spec.canvasHeight,
      backgroundColor: section.color || '#FFFFFF',
      preserveObjectStacking: true,
      selection: true,
    });
    fabricRef.current = fc;

    const syncObjectToStore = (target: TaggedFabricObject | undefined, commitHistory: boolean) => {
      if (!target || target.isGuide || !target.elementId || isSyncingFromStoreRef.current) return;
      const state = useConfiguratorStore.getState();
      const currSpec = SECTION_SPECS[state.activeSection];
      const center = target.getCenterPoint();
      const baseX = target._baseScaleX ?? 1;
      const baseY = target._baseScaleY ?? 1;
      const patch: Partial<CanvasElement> = {
        x: Math.max(0.02, Math.min(0.98, center.x / currSpec.canvasWidth)),
        y: Math.max(0.02, Math.min(0.98, center.y / currSpec.canvasHeight)),
        scaleX: Number(((target.scaleX ?? 1) / baseX).toFixed(4)),
        scaleY: Number(((target.scaleY ?? 1) / baseY).toFixed(4)),
        angle: Number((target.angle ?? 0).toFixed(2)),
      };
      state.updateElement(state.activeSection, target.elementId, patch, commitHistory);
      if (commitHistory) {
        void state.refreshPricing();
      }
    };

    fc.on('selection:created', (e) => {
      if (isSyncingFromStoreRef.current) return;
      const sel = e.selected?.[0] as TaggedFabricObject | undefined;
      setSelectedElementId(sel?.elementId ?? null);
    });

    fc.on('selection:updated', (e) => {
      if (isSyncingFromStoreRef.current) return;
      const sel = e.selected?.[0] as TaggedFabricObject | undefined;
      setSelectedElementId(sel?.elementId ?? null);
    });

    fc.on('selection:cleared', () => {
      if (isSyncingFromStoreRef.current) return;
      setSelectedElementId(null);
    });

    fc.on('object:moving', (e) => {
      isInteractingRef.current = true;
      syncObjectToStore(e.target as TaggedFabricObject, false);
    });

    fc.on('object:scaling', (e) => {
      isInteractingRef.current = true;
      syncObjectToStore(e.target as TaggedFabricObject, false);
    });

    fc.on('object:rotating', (e) => {
      isInteractingRef.current = true;
      syncObjectToStore(e.target as TaggedFabricObject, false);
    });

    fc.on('object:modified', (e) => {
      isInteractingRef.current = false;
      syncObjectToStore(e.target as TaggedFabricObject, true);
    });

    fc.on('text:changed', (e) => {
      const target = e.target as (IText & TaggedFabricObject) | undefined;
      if (!target || !target.elementId || isSyncingFromStoreRef.current) return;
      const state = useConfiguratorStore.getState();
      state.updateElement(
        state.activeSection,
        target.elementId,
        { text: target.text ?? '' },
        false
      );
    });

    return () => {
      fc.dispose();
      fabricRef.current = null;
    };
    // Re-create canvas cleanly when section dimensions change
  }, [activeSection, spec.canvasWidth, spec.canvasHeight, setSelectedElementId]);

  // Keyboard delete shortcut for selected object
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Delete' && e.key !== 'Backspace') return;
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') return;
      const fc = fabricRef.current;
      const activeObj = fc?.getActiveObject() as (IText & TaggedFabricObject) | undefined;
      if (!activeObj || activeObj.isEditing || !activeObj.elementId) return;
      e.preventDefault();
      deleteElement(activeSection, activeObj.elementId);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSection, deleteElement]);

  // Synchronize Zustand section state -> Fabric Canvas
  useEffect(() => {
    const fc = fabricRef.current;
    if (!fc) return;
    if (isInteractingRef.current) return;

    let cancelled = false;
    isSyncingFromStoreRef.current = true;

    const sync = async () => {
      fc.backgroundColor = section.color || '#FFFFFF';

      // Clear and rebuild objects deterministically when not dragging
      const existingObjs = fc.getObjects() as TaggedFabricObject[];
      const existingById = new Map<string, TaggedFabricObject>();
      for (const obj of existingObjs) {
        if (obj.elementId) existingById.set(obj.elementId, obj);
      }

      // Remove guides and stale objects
      for (const obj of [...existingObjs]) {
        if (obj.isGuide) {
          fc.remove(obj);
        } else if (obj.elementId && !section.elements.some((el) => el.id === obj.elementId)) {
          fc.remove(obj);
        }
      }

      // Add or update elements
      for (const el of section.elements) {
        if (cancelled) return;
        const cx = el.x * spec.canvasWidth;
        const cy = el.y * spec.canvasHeight;
        const existing = existingById.get(el.id);

        if (el.type === 'text') {
          const txtEl = el as TextCanvasElement;
          if (existing && existing instanceof IText) {
            const it = existing as IText & TaggedFabricObject;
            if (!it.isEditing) {
              it.set({
                text: txtEl.text,
                fill: txtEl.fill,
                fontSize: txtEl.fontSize,
                fontFamily: txtEl.fontFamily,
                fontWeight: txtEl.fontWeight,
                textAlign: txtEl.textAlign,
                left: cx,
                top: cy,
                scaleX: txtEl.scaleX,
                scaleY: txtEl.scaleY,
                angle: txtEl.angle,
                originX: 'center',
                originY: 'center',
              });
              it.setCoords();
            }
          } else {
            if (existing) fc.remove(existing);
            const it = new IText(txtEl.text, {
              left: cx,
              top: cy,
              originX: 'center',
              originY: 'center',
              fill: txtEl.fill,
              fontSize: txtEl.fontSize,
              fontFamily: txtEl.fontFamily,
              fontWeight: txtEl.fontWeight,
              textAlign: txtEl.textAlign,
              scaleX: txtEl.scaleX,
              scaleY: txtEl.scaleY,
              angle: txtEl.angle,
              cornerColor: '#0f172a',
              cornerStrokeColor: '#ffffff',
              borderColor: '#2563eb',
              cornerSize: 9,
              transparentCorners: false,
            }) as IText & TaggedFabricObject;
            it.elementId = txtEl.id;
            fc.add(it);
          }
        } else if (el.type === 'image') {
          const imgEl = el as ImageCanvasElement;
          if (existing && existing instanceof FabricImage) {
            const imgObj = existing as FabricImage & TaggedFabricObject;
            const baseX = imgObj._baseScaleX ?? (imgObj.width ? (imgEl.widthNorm * spec.canvasWidth) / imgObj.width : 1);
            const baseY = imgObj._baseScaleY ?? (imgObj.height ? (imgEl.heightNorm * spec.canvasHeight) / imgObj.height : baseX);
            imgObj._baseScaleX = baseX;
            imgObj._baseScaleY = baseY;
            imgObj.set({
              left: cx,
              top: cy,
              scaleX: baseX * imgEl.scaleX,
              scaleY: baseY * imgEl.scaleY,
              angle: imgEl.angle,
              originX: 'center',
              originY: 'center',
            });
            imgObj.setCoords();
          } else {
            if (existing) fc.remove(existing);
            try {
              const fImg = (await FabricImage.fromURL(imgEl.src, {
                crossOrigin: 'anonymous',
              })) as FabricImage & TaggedFabricObject;
              if (cancelled) return;
              const targetBaseW = imgEl.widthNorm * spec.canvasWidth;
              const targetBaseH = imgEl.heightNorm * spec.canvasHeight;
              const baseScaleX = fImg.width ? targetBaseW / fImg.width : 1;
              const baseScaleY = fImg.height ? targetBaseH / fImg.height : baseScaleX;
              fImg._baseScaleX = baseScaleX;
              fImg._baseScaleY = baseScaleY;
              fImg.set({
                left: cx,
                top: cy,
                originX: 'center',
                originY: 'center',
                scaleX: baseScaleX * imgEl.scaleX,
                scaleY: baseScaleY * imgEl.scaleY,
                angle: imgEl.angle,
                cornerColor: '#0f172a',
                cornerStrokeColor: '#ffffff',
                borderColor: '#2563eb',
                cornerSize: 9,
                transparentCorners: false,
              });
              fImg.elementId = imgEl.id;
              fc.add(fImg);
            } catch {
              // Ignore invalid image URL
            }
          }
        }
      }

      // Draw optional guide line (e.g. Roof valance fold line) on top, non-selectable
      if (spec.guideLineY !== undefined) {
        const yPos = spec.guideLineY * spec.canvasHeight;
        const isDark = isHexDark(section.color);
        const guideColor = isDark ? 'rgba(255,255,255,0.45)' : 'rgba(15,23,42,0.28)';
        const line = new Line([0, yPos, spec.canvasWidth, yPos], {
          stroke: guideColor,
          strokeWidth: 1.5,
          strokeDashArray: [6, 5],
          selectable: false,
          evented: false,
          excludeFromExport: true,
        }) as Line & TaggedFabricObject;
        line.isGuide = true;
        fc.add(line);

        if (spec.guideLabel) {
          const label = new FabricText(spec.guideLabel, {
            left: 10,
            top: yPos + 5,
            fontSize: 11,
            fontFamily: 'Inter',
            fill: guideColor,
            selectable: false,
            evented: false,
            excludeFromExport: true,
          }) as FabricText & TaggedFabricObject;
          label.isGuide = true;
          fc.add(label);
        }
      }

      // Restore active selection matching selectedElementId
      if (selectedElementId) {
        const match = (fc.getObjects() as TaggedFabricObject[]).find(
          (o) => o.elementId === selectedElementId
        );
        if (match && fc.getActiveObject() !== match) {
          fc.setActiveObject(match);
        }
      } else if (fc.getActiveObject()) {
        fc.discardActiveObject();
      }

      fc.renderAll();
      isSyncingFromStoreRef.current = false;
    };

    void sync();
    return () => {
      cancelled = true;
      isSyncingFromStoreRef.current = false;
    };
  }, [section.color, section.elements, selectedElementId, spec]);

  // Wait: ensure image scaleX/scaleY from Fabric drag maps accurately back to textureCompositor!
  // Let's verify: in textureCompositor, drawW = imgEl.widthNorm * regionW * imgEl.scaleX.
  // In CanvasEditor above, fImg.scaleX = baseScale * imgEl.scaleX where baseScale = (imgEl.widthNorm * spec.canvasWidth) / fImg.width.
  // When Fabric scales fImg, fImg.scaleX becomes `baseScale * newScaleX`, so `newScaleX = fImg.scaleX / baseScale`!
  // Let's make sure syncObjectToStore divides by `_baseScale` when present!
  // Wait — we can attach `_baseScale` directly inside the image creation & update `syncObjectToStore` via a clean effect or ref!
  // Let's update `CanvasEditor` right below with `_baseScale` handling so resizing images in 2D matches 3D pixel-for-pixel!

  return (
    <div ref={containerRef} className="w-full flex flex-col items-center">
      <div
        className="relative rounded-xl border border-slate-200 bg-slate-100/70 p-2 shadow-inner overflow-hidden flex items-center justify-center"
        style={{
          width: Math.round(spec.canvasWidth * displayScale) + 16,
          height: Math.round(spec.canvasHeight * displayScale) + 16,
        }}
      >
        <div
          style={{
            width: spec.canvasWidth,
            height: spec.canvasHeight,
            transform: `scale(${displayScale})`,
            transformOrigin: 'top left',
          }}
          className="shadow-sm ring-1 ring-slate-300/70 rounded-md overflow-hidden bg-white"
        >
          <canvas ref={canvasElRef} />
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between w-full text-xs text-slate-500 px-1 gap-2">
        <span>Drag, resize, or rotate elements directly on canvas</span>
        <span>Double-click text to edit inline • Del to remove</span>
      </div>
    </div>
  );
};

function isHexDark(hex: string): boolean {
  const clean = (hex || '#ffffff').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}
