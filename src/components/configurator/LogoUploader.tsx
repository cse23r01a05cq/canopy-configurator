import React, { useRef, useState } from 'react';
import { ImagePlus, Sparkles, AlertCircle } from 'lucide-react';
import { useConfiguratorStore } from '../../store/configuratorStore';
import { SECTION_SPECS } from '../../utils/sectionSpecs';
import type { ImageCanvasElement } from '../../types/configurator';

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

const SAMPLE_BRAND_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="120" viewBox="0 0 320 120">
    <rect x="6" y="6" width="308" height="108" rx="18" fill="#0f172a" stroke="#38bdf8" stroke-width="4"/>
    <polygon points="48,84 72,32 96,84" fill="#38bdf8"/>
    <text x="114" y="58" fill="#ffffff" font-family="Arial, sans-serif" font-weight="800" font-size="24">APEX OUTDOOR</text>
    <text x="114" y="84" fill="#94a3b8" font-family="Arial, sans-serif" font-weight="600" font-size="13" letter-spacing="2">EVENT &amp; EXPO GEAR</text>
  </svg>`
)}`;

export const LogoUploader: React.FC = () => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeSection = useConfiguratorStore((s) => s.activeSection);
  const addElement = useConfiguratorStore((s) => s.addElement);

  const addImageDataUrl = (
    src: string,
    fileName: string,
    mimeType: string,
    fileSize: number
  ) => {
    const img = new Image();
    img.onload = () => {
      const spec = SECTION_SPECS[activeSection];
      const aspect = img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
      const widthNorm = activeSection === 'halfWalls' ? 0.24 : 0.28;
      const pixelW = widthNorm * spec.canvasWidth;
      const pixelH = pixelW / Math.max(0.2, aspect);
      const heightNorm = Math.min(0.65, pixelH / spec.canvasHeight);

      const element: ImageCanvasElement = {
        id: `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'image',
        src,
        fileName,
        mimeType,
        fileSize,
        x: 0.5,
        y: activeSection === 'roof' ? 0.52 : 0.48,
        widthNorm,
        heightNorm,
        scaleX: 1,
        scaleY: 1,
        angle: 0,
        opacity: 1,
      };
      addElement(activeSection, element);
      setError(null);
    };
    img.onerror = () => {
      setError('Could not decode the selected image file. Please try a valid PNG, JPG, or SVG.');
    };
    img.src = src;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Unsupported file format. Please upload a PNG, JPG, or SVG logo.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('File exceeds 5 MB limit. Please compress your logo and retry.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        addImageDataUrl(reader.result, file.name, file.type, file.size);
      }
    };
    reader.onerror = () => setError('Failed to read the uploaded file.');
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          Company Logo Upload
        </h4>
        <span className="text-[11px] text-slate-400">PNG, JPG, SVG • Max 5MB</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 hover:border-slate-400 text-xs font-semibold text-slate-800 transition-colors"
        >
          <ImagePlus className="w-4 h-4 text-blue-600" />
          Upload Logo File
        </button>

        <button
          type="button"
          onClick={() =>
            addImageDataUrl(SAMPLE_BRAND_SVG, 'apex-outdoor-sample.svg', 'image/svg+xml', 640)
          }
          className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          Insert Sample Logo
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
