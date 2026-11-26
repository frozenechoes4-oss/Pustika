import * as pdfjsLib from 'pdfjs-dist';

let workerInitialized = false;

function ensurePdfWorker(): void {
  if (workerInitialized) return;
  workerInitialized = true;
  if (typeof window !== 'undefined' && typeof Worker !== 'undefined') {
    try {
      const worker = new Worker(
        new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url),
        { type: 'module' },
      );
      pdfjsLib.GlobalWorkerOptions.workerPort = worker;
      return;
    } catch {
      // Fallback to workerSrc below
    }
  }
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString();
}

export async function loadPdfDocument(bytes: Uint8Array) {
  ensurePdfWorker();
  // Clone bytes so worker ArrayBuffer transfer never detaches cached buffer
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const task = pdfjsLib.getDocument({
    data: copy,
    useSystemFonts: true,
  });
  const pdf = await task.promise;
  return {
    pdf,
    destroy: () => task.destroy(),
  };
}

export async function getPdfPageCount(bytes: Uint8Array): Promise<number> {
  const { pdf, destroy } = await loadPdfDocument(bytes);
  const count = pdf.numPages;
  await destroy();
  return count;
}
