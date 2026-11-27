/**
 * Client-side PDF export at an exact physical page size.
 * The element is rasterised at print resolution (≈300 dpi for labels, ≈240 dpi
 * for A4) and placed edge-to-edge on a page of the same size.
 */

export type PdfPageFormat = 'label-4x6' | 'a4';

const PAGE = {
  'label-4x6': { unit: 'in' as const, w: 4, h: 6, dpi: 300 },
  a4: { unit: 'mm' as const, w: 210, h: 297, dpi: 240 },
};

const CSS_DPI = 96;

export async function downloadElementAsPdf(el: HTMLElement, format: PdfPageFormat, filename: string) {
  const [{ toCanvas }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
  const page = PAGE[format];

  // Make sure web fonts are ready so text renders in the right typeface
  if (document.fonts?.ready) await document.fonts.ready;

  const canvas = await toCanvas(el, {
    pixelRatio: page.dpi / CSS_DPI,
    backgroundColor: '#ffffff',
    cacheBust: true,
  });

  const pdf = new jsPDF({
    unit: page.unit,
    format: [page.w, page.h],
    orientation: page.h >= page.w ? 'portrait' : 'landscape',
    compress: true,
  });
  pdf.setProperties({ title: filename.replace(/\.pdf$/i, ''), creator: 'Demo Logistics' });
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, page.w, page.h, undefined, 'FAST');
  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
