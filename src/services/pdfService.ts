import { jsPDF } from 'jspdf';
import type {
  ImageCanvasElement,
  ProductConfiguration,
  SectionId,
  TextCanvasElement,
} from '../types/configurator';
import {
  FRAME_OPTIONS,
  HALF_WALL_OPTIONS,
  SECTION_ORDER,
  SECTION_SPECS,
  SIDE_WALL_OPTIONS,
} from '../utils/sectionSpecs';
import { renderWallCanvas } from '../utils/textureCompositor';

export interface PdfGenerationInput {
  configuration: ProductConfiguration;
  activeSection: SectionId;
  preview3DDataUrl?: string | null;
  preview2DDataUrl?: string | null;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [255, 255, 255];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [Number.isNaN(r) ? 255 : r, Number.isNaN(g) ? 255 : g, Number.isNaN(b) ? 255 : b];
}

function isSectionVisible(cfg: ProductConfiguration, secId: SectionId): boolean {
  if (secId === 'roof') return true;
  if (secId === 'frontWall') return cfg.sideWallOption !== 'no-walls';
  if (secId === 'leftWall' || secId === 'rightWall') {
    return cfg.sideWallOption === '3-walls-single' || cfg.sideWallOption === '3-walls-double';
  }
  if (secId === 'halfWalls') return cfg.halfWallOption !== 'none';
  return false;
}

export async function generateConfigurationPdf({
  configuration,
  activeSection,
  preview3DDataUrl,
  preview2DDataUrl,
}: PdfGenerationInput): Promise<string> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = 14;

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > 280) {
      doc.addPage();
      y = 16;
    }
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('MVP VISUALS — PRODUCTION SPECIFICATION', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(`${configuration.productName} | Configuration ID: ${configuration.configurationId}`, margin, 19);
  doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - margin, 19, { align: 'right' });

  y = 36;

  // Visual Previews Row (3D + 2D)
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Visual Previews', margin, y);
  y += 4;

  const boxW = (contentWidth - 6) / 2;
  const boxH = 54;

  // 3D Preview Box
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, boxW, boxH, 2, 2, 'FD');
  if (preview3DDataUrl) {
    try {
      doc.addImage(preview3DDataUrl, 'PNG', margin + 2, y + 2, boxW - 4, boxH - 10, undefined, 'FAST');
    } catch {
      doc.setFontSize(8);
      doc.text('3D snapshot unavailable', margin + boxW / 2, y + boxH / 2, { align: 'center' });
    }
  } else {
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('3D snapshot unavailable', margin + boxW / 2, y + boxH / 2, { align: 'center' });
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('3D Interactive View', margin + boxW / 2, y + boxH - 2.5, { align: 'center' });

  // 2D Preview Box (use provided Fabric export or render fallback)
  const box2X = margin + boxW + 6;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(box2X, y, boxW, boxH, 2, 2, 'FD');

  let final2DUrl = preview2DDataUrl;
  if (!final2DUrl) {
    try {
      const rendered = await renderWallCanvas(configuration.sections[activeSection]);
      final2DUrl = rendered.toDataURL('image/png');
    } catch {
      final2DUrl = null;
    }
  }

  if (final2DUrl) {
    try {
      doc.addImage(final2DUrl, 'PNG', box2X + 2, y + 2, boxW - 4, boxH - 10, undefined, 'FAST');
    } catch {
      doc.setFontSize(8);
      doc.text('2D panel snapshot unavailable', box2X + boxW / 2, y + boxH / 2, { align: 'center' });
    }
  }
  doc.text(
    `2D Panel View (${SECTION_SPECS[activeSection].shortLabel})`,
    box2X + boxW / 2,
    y + boxH - 2.5,
    { align: 'center' }
  );

  y += boxH + 10;

  // Product & Hardware Selections
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Selected Hardware & Wall Configuration', margin, y);
  y += 5;

  const frameLabel =
    FRAME_OPTIONS.find((f) => f.id === configuration.frameOption)?.label ?? configuration.frameOption;
  const sideWallLabel =
    SIDE_WALL_OPTIONS.find((s) => s.id === configuration.sideWallOption)?.label ??
    configuration.sideWallOption;
  const halfWallLabel =
    HALF_WALL_OPTIONS.find((h) => h.id === configuration.halfWallOption)?.label ??
    configuration.halfWallOption;

  const specRows: Array<[string, string]> = [
    ['Product', configuration.productName],
    ['Configuration ID', configuration.configurationId],
    ['Frame Kit', frameLabel],
    ['Side Walls', sideWallLabel],
    ['Half Walls', halfWallLabel],
  ];

  doc.setFontSize(9);
  for (const [k, v] of specRows) {
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, y, contentWidth, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(51, 65, 85);
    doc.text(k, margin + 3, y + 4.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(v, margin + 45, y + 4.8);
    y += 7.5;
  }

  y += 6;

  // Colors & Custom Artwork Breakdown
  checkPageBreak(30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Colors, Logos & Custom Text Details', margin, y);
  y += 5;

  for (const secId of SECTION_ORDER) {
    if (!isSectionVisible(configuration, secId)) continue;
    const sec = configuration.sections[secId];
    checkPageBreak(18);

    // Section bar with color swatch
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, contentWidth, 7.5, 'FD');

    const [r, g, b] = hexToRgb(sec.color);
    doc.setFillColor(r, g, b);
    doc.setDrawColor(148, 163, 184);
    doc.rect(margin + 3, y + 1.5, 4.5, 4.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(`${SECTION_SPECS[secId].label}  —  Color: ${sec.color.toUpperCase()}`, margin + 10, y + 5.2);
    y += 9;

    if (sec.elements.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('No logos or text placed on this panel.', margin + 4, y + 2);
      y += 6;
      continue;
    }

    for (const el of sec.elements) {
      checkPageBreak(8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      const posX = Math.round(el.x * 100);
      const posY = Math.round(el.y * 100);

      if (el.type === 'image') {
        const img = el as ImageCanvasElement;
        const sizePct = Math.round(img.widthNorm * img.scaleX * 100);
        doc.text(
          `• Logo: "${img.fileName}" | Size: ${sizePct}% width | Pos: (${posX}%, ${posY}%) | Rot: ${Math.round(img.angle)}°`,
          margin + 4,
          y + 2
        );
      } else {
        const txt = el as TextCanvasElement;
        const effectivePt = Math.round(txt.fontSize * txt.scaleY);
        doc.text(
          `• Text: "${txt.text.replace(/\n/g, ' ')}" | Font: ${txt.fontFamily} (${effectivePt}px) | Color: ${txt.fill} | Pos: (${posX}%, ${posY}%) | Rot: ${Math.round(txt.angle)}°`,
          margin + 4,
          y + 2
        );
      }
      y += 5.5;
    }
    y += 2;
  }

  y += 4;
  checkPageBreak(35);

  // Itemized Pricing Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Itemized Pricing Summary', margin, y);
  y += 5;

  doc.setFontSize(9);
  for (const item of configuration.pricing.lineItems) {
    checkPageBreak(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(item.label, margin + 2, y + 4);
    const amountText =
      item.amount < 0 ? `-$${Math.abs(item.amount).toFixed(2)}` : `$${item.amount.toFixed(2)}`;
    doc.text(amountText, pageWidth - margin - 2, y + 4, { align: 'right' });
    doc.setDrawColor(241, 245, 249);
    doc.line(margin, y + 5.5, pageWidth - margin, y + 5.5);
    y += 6.5;
  }

  y += 2;
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(margin, y, contentWidth, 10, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(255, 255, 255);
  doc.text('FINAL TOTAL PRICE', margin + 4, y + 6.6);
  doc.text(
    `$${configuration.pricing.totalPrice.toFixed(2)} ${configuration.pricing.currency}`,
    pageWidth - margin - 4,
    y + 6.6,
    { align: 'right' }
  );

  const fileName = `MVP-10x10-Canopy-${configuration.configurationId}.pdf`;
  doc.save(fileName);
  return fileName;
}
