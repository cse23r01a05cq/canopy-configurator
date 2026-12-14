import type { CanvasElement, ImageCanvasElement, SectionConfig, TextCanvasElement } from '../types/configurator';
import { SECTION_SPECS } from './sectionSpecs';

const imageCache = new Map<string, HTMLImageElement>();

export function loadCachedImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawElementOnContext(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  regionX: number,
  regionY: number,
  regionW: number,
  regionH: number,
  specWidth: number,
  loadedImages: Map<string, HTMLImageElement>
) {
  const cx = regionX + el.x * regionW;
  const cy = regionY + el.y * regionH;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((el.angle * Math.PI) / 180);
  ctx.globalAlpha = el.opacity ?? 1;

  if (el.type === 'image') {
    const imgEl = el as ImageCanvasElement;
    const img = loadedImages.get(imgEl.src);
    if (img) {
      const drawW = imgEl.widthNorm * regionW * imgEl.scaleX;
      const drawH = imgEl.heightNorm * regionH * imgEl.scaleY;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    }
  } else if (el.type === 'text') {
    const txtEl = el as TextCanvasElement;
    // Scale font size proportionally from reference editor width (specWidth) to target region width
    const scaleFactor = regionW / specWidth;
    const fontPx = Math.max(8, txtEl.fontSize * scaleFactor * txtEl.scaleY);
    const stretchX = txtEl.scaleX / Math.max(0.01, txtEl.scaleY);

    ctx.scale(stretchX, 1);
    ctx.font = `${txtEl.fontWeight === 'bold' ? '700' : '500'} ${fontPx}px "${txtEl.fontFamily}", sans-serif`;
    ctx.fillStyle = txtEl.fill || '#111827';
    ctx.textAlign = txtEl.textAlign || 'center';
    ctx.textBaseline = 'middle';

    const lines = (txtEl.text || '').split('\n');
    const lineHeight = fontPx * 1.18;
    const startY = -((lines.length - 1) * lineHeight) / 2;
    lines.forEach((line, idx) => {
      ctx.fillText(line, 0, startY + idx * lineHeight);
    });
  }

  ctx.restore();
}

async function preloadSectionImages(elements: CanvasElement[]): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>();
  const imageEls = elements.filter((e): e is ImageCanvasElement => e.type === 'image');
  await Promise.all(
    imageEls.map(async (el) => {
      try {
        const img = await loadCachedImage(el.src);
        map.set(el.src, img);
      } catch {
        // Ignore broken image gracefully
      }
    })
  );
  return map;
}

/**
 * Generates the 1024x1024 UV-mapped canopy roof atlas for the supplied GLB models.
 *
 * Inspected UV layout across Tent_8_8.glb, Tent 6.5_6.5.glb, and Tent_5_5.glb (with flipY=false):
 * - Center (0.5, 0.5) is the top pyramid peak
 * - Bottom quadrant (V ~ 0.54..0.97, U ~ 0.22..0.78) is the FRONT (+Z) slope + valance
 * - Top quadrant (rotated 180 deg) is BACK (-Z)
 * - Right quadrant (rotated -90 deg) is RIGHT (+X)
 * - Left quadrant (rotated +90 deg) is LEFT (-X)
 */
export async function renderRoofAtlasCanvas(
  section: SectionConfig,
  mirrorToAllSides: boolean,
  targetCanvas?: HTMLCanvasElement
): Promise<HTMLCanvasElement> {
  const size = 1024;
  const canvas = targetCanvas ?? document.createElement('canvas');
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size;
    canvas.height = size;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const baseColor = section.color || '#FFFFFF';
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle seam & valance hem shading for fabric depth
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
  ctx.lineWidth = 3;
  // Diagonal pyramid hip seams
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, size);
  ctx.moveTo(size, 0);
  ctx.lineTo(0, size);
  ctx.stroke();

  // Eave / valance fold frame
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
  ctx.lineWidth = 4;
  ctx.strokeRect(size * 0.14, size * 0.14, size * 0.72, size * 0.72);
  ctx.restore();

  const loadedImages = await preloadSectionImages(section.elements);
  const spec = SECTION_SPECS.roof;

  // Front (+Z) panel coordinates in UV space (flipY=false)
  const regionW = size * 0.54; // U: 0.23..0.77
  const regionH = size * 0.41; // V: 0.55..0.96
  const regionX = (size - regionW) / 2;
  const regionY = size * 0.55;

  const drawPanel = (rotationRad: number) => {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(rotationRad);
    ctx.translate(-size / 2, -size / 2);

    for (const el of section.elements) {
      drawElementOnContext(
        ctx,
        el,
        regionX,
        regionY,
        regionW,
        regionH,
        spec.canvasWidth,
        loadedImages
      );
    }
    ctx.restore();
  };

  // Always draw front (+Z) roof slope + valance
  drawPanel(0);

  // Mirror across Back, Right, Left panels when enabled
  if (mirrorToAllSides) {
    drawPanel(Math.PI);
    drawPanel(-Math.PI / 2);
    drawPanel(Math.PI / 2);
  }

  return canvas;
}

/**
 * Renders an individual wall or half-wall canvas texture (and 2D PDF preview snapshot).
 */
export async function renderWallCanvas(
  section: SectionConfig,
  targetCanvas?: HTMLCanvasElement
): Promise<HTMLCanvasElement> {
  const spec = SECTION_SPECS[section.id];
  const width = 1024;
  const height = Math.round((spec.canvasHeight / spec.canvasWidth) * width);

  const canvas = targetCanvas ?? document.createElement('canvas');
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = section.color || '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Subtle stitched hem border
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, width - 16, height - 16);
  ctx.restore();

  const loadedImages = await preloadSectionImages(section.elements);
  for (const el of section.elements) {
    drawElementOnContext(ctx, el, 0, 0, width, height, spec.canvasWidth, loadedImages);
  }

  return canvas;
}
