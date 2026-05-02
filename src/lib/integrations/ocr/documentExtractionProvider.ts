export type DocumentExtractionInput = {
  claimId: string;
  documentType: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  bytes?: Buffer;
};

export type DocumentExtractionResult = {
  provider: string;
  text: string;
  fields: {
    invoiceNumber?: string;
    purchaseDate?: string;
    productName?: string;
    brand?: string;
    sellerName?: string;
  };
  confidence: number;
  warnings: string[];
};

export type DocumentExtractionProvider = {
  extractDocument(input: DocumentExtractionInput): Promise<DocumentExtractionResult>;
};

export class MockDocumentExtractionProvider implements DocumentExtractionProvider {
  async extractDocument(input: DocumentExtractionInput): Promise<DocumentExtractionResult> {
    return {
      provider: "mock",
      text: "",
      fields: {},
      confidence: 0,
      warnings: [`Mock OCR skipped for ${input.fileName}. Upload is stored, but no document text was extracted.`]
    };
  }
}

export class ProductionDocumentExtractionProviderPlaceholder implements DocumentExtractionProvider {
  async extractDocument(_input: DocumentExtractionInput): Promise<DocumentExtractionResult> {
    void _input;

    if (!process.env.OCR_API_KEY) {
      throw new Error("OCR_API_KEY is required when CLAIMPILOT_OCR_PROVIDER is not mock.");
    }

    throw new Error(
      "Production OCR is not implemented yet. Replace ProductionDocumentExtractionProviderPlaceholder with Google Document AI, AWS Textract, Azure Document Intelligence, or a vision/OCR pipeline."
    );
  }
}

export function getDocumentExtractionProvider(): DocumentExtractionProvider {
  if ((process.env.CLAIMPILOT_OCR_PROVIDER ?? "mock") === "mock") {
    return new MockDocumentExtractionProvider();
  }

  return new ProductionDocumentExtractionProviderPlaceholder();
}
