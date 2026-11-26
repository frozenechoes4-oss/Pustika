export interface PdfPageContent {
  kicker: string;
  heading: string;
  subtitle: string;
  sections: {
    title: string;
    lines: string[];
  }[];
  footerNote: string;
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function buildPageStream(page: PdfPageContent, pageIndex: number, totalPages: number): string {
  const cmds: string[] = [];

  // Clean subtle top cobalt accent bar (thin institutional rule)
  cmds.push('0.059 0.298 0.506 rg');
  cmds.push('54 758 504 3 re f');

  // Kicker
  cmds.push('0.278 0.333 0.412 rg');
  cmds.push('BT /F2 9 Tf 54 736 Td (' + escapePdfText(page.kicker) + ') Tj ET');

  // Heading
  cmds.push('0.059 0.090 0.165 rg');
  cmds.push('BT /F2 20 Tf 54 708 Td (' + escapePdfText(page.heading) + ') Tj ET');

  // Subtitle
  cmds.push('0.278 0.333 0.412 rg');
  cmds.push('BT /F1 11 Tf 54 686 Td (' + escapePdfText(page.subtitle) + ') Tj ET');

  // Horizontal divider
  cmds.push('0.886 0.910 0.941 RG 0.8 w');
  cmds.push('54 670 m 558 670 l S');

  let y = 642;
  for (const section of page.sections) {
    if (y < 110) break;
    cmds.push('0.059 0.298 0.506 rg');
    cmds.push(`BT /F2 12 Tf 54 ${y} Td (${escapePdfText(section.title)}) Tj ET`);
    y -= 20;

    cmds.push('0.118 0.161 0.231 rg');
    for (const line of section.lines) {
      if (y < 90) break;
      cmds.push(`BT /F1 10.5 Tf 54 ${y} Td (${escapePdfText(line)}) Tj ET`);
      y -= 16;
    }
    y -= 14;
  }

  // Footer hairline & page number
  cmds.push('0.886 0.910 0.941 RG 0.6 w');
  cmds.push('54 64 m 558 64 l S');
  cmds.push('0.392 0.455 0.545 rg');
  cmds.push(`BT /F1 8.5 Tf 54 48 Td (${escapePdfText(page.footerNote)}) Tj ET`);
  cmds.push(
    `BT /F1 8.5 Tf 496 48 Td (${escapePdfText(`Page ${pageIndex + 1} of ${totalPages}`)}) Tj ET`,
  );

  return cmds.join('\n');
}

/**
 * Generates a valid, self-contained multi-page PDF 1.4 binary Uint8Array
 * with standard Helvetica fonts so pdfjs-dist and native PDF readers render it cleanly.
 */
export function createStructuredPdfBytes(pages: PdfPageContent[]): Uint8Array {
  const safePages =
    pages.length > 0
      ? pages
      : [
          {
            kicker: 'Patro Document Archive',
            heading: 'Untitled Document',
            subtitle: 'Generated PDF document',
            sections: [{ title: 'Overview', lines: ['Empty document placeholder.'] }],
            footerNote: 'Patro Bilingual PDF Platform',
          },
        ];

  const encoder = new TextEncoder();
  const objects: string[] = [];

  // Object 1: Catalog
  // Object 2: Pages
  // Object 3: Font F1 (Helvetica)
  // Object 4: Font F2 (Helvetica-Bold)
  // Then for each page i: Page object (5 + i*2) and Content stream object (6 + i*2)
  const pageObjNums: number[] = [];
  for (let i = 0; i < safePages.length; i++) {
    pageObjNums.push(5 + i * 2);
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${safePages.length} >>\nendobj\n`,
  );
  objects.push(
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  );
  objects.push(
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
  );

  for (let i = 0; i < safePages.length; i++) {
    const pageObjNum = 5 + i * 2;
    const contentObjNum = 6 + i * 2;
    const stream = buildPageStream(safePages[i], i, safePages.length);
    const streamLength = encoder.encode(stream).length;

    objects.push(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentObjNum} 0 obj\n<< /Length ${streamLength} >>\nstream\n${stream}\nendstream\nendobj\n`,
    );
  }

  const header = '%PDF-1.4\n';
  const chunks: Uint8Array[] = [encoder.encode(header)];
  const offsets: number[] = [0];
  let currentOffset = chunks[0].length;

  for (const obj of objects) {
    offsets.push(currentOffset);
    const encoded = encoder.encode(obj);
    chunks.push(encoded);
    currentOffset += encoded.length;
  }

  const xrefStart = currentOffset;
  let xref = `xref\n0 ${objects.length + 1}\n`;
  xref += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(encoder.encode(xref));

  const totalLength = chunks.reduce((sum, arr) => sum + arr.length, 0);
  const result = new Uint8Array(totalLength);
  let pos = 0;
  for (const chunk of chunks) {
    result.set(chunk, pos);
    pos += chunk.length;
  }
  return result;
}
