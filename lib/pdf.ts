// Server-only PDF helpers: page count and the free "read a sample" excerpt.
import { PDFDocument } from "pdf-lib";

export type PdfFacts = { pages: number; sample: Buffer | null; samplePages: number };

/** Default sample: about 10% of the book, at least 3 and at most 15 pages. */
export function defaultSamplePages(pages: number): number {
  return Math.max(1, Math.min(pages, Math.max(3, Math.min(15, Math.round(pages * 0.1)))));
}

/**
 * Reads the PDF once: counts pages and builds a sample PDF from the first pages.
 * Encrypted or unusual PDFs still sell — they just get no sample.
 */
export async function analysePdf(pdf: Buffer, wantedSamplePages?: number | null): Promise<PdfFacts | null> {
  try {
    const doc = await PDFDocument.load(pdf, { ignoreEncryption: true, updateMetadata: false });
    const pages = doc.getPageCount();
    const samplePages = Math.max(0, Math.min(pages, wantedSamplePages ?? defaultSamplePages(pages)));
    if (!samplePages) return { pages, sample: null, samplePages: 0 };

    const sampleDoc = await PDFDocument.create();
    const copied = await sampleDoc.copyPages(doc, Array.from({ length: samplePages }, (_, i) => i));
    copied.forEach((page) => sampleDoc.addPage(page));
    sampleDoc.setTitle(`${doc.getTitle() ?? "Sample"} (sample)`);
    sampleDoc.setProducer("Maekandex Bookstore");
    return { pages, sample: Buffer.from(await sampleDoc.save()), samplePages };
  } catch (error) {
    console.warn("[pdf] could not analyse PDF:", (error as Error).message);
    return null;
  }
}
