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

export class OpenAIDocumentExtractionProvider implements DocumentExtractionProvider {
  async extractDocument(input: DocumentExtractionInput): Promise<DocumentExtractionResult> {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is required when CLAIMPILOT_OCR_PROVIDER is openai.");
    }

    if (!input.bytes?.byteLength) {
      return {
        provider: "openai",
        text: "",
        fields: {},
        confidence: 0,
        warnings: ["No file bytes were available for document extraction."]
      };
    }

    const model = process.env.OPENAI_OCR_MODEL ?? "gpt-4o-mini";
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        input: [
          {
            role: "user",
            content: [
              {
                type: "input_text",
                text:
                  "Extract useful warranty-claim details from this uploaded document. Return only JSON with keys: text, fields, confidence, warnings. fields may include invoiceNumber, purchaseDate, productName, brand, sellerName. Use empty strings or omit unknown fields. Do not give legal advice."
              },
              {
                type: "input_file",
                filename: input.fileName,
                file_data: `data:${input.mimeType};base64,${input.bytes.toString("base64")}`
              }
            ]
          }
        ]
      })
    });

    const body = (await response.json().catch(() => null)) as OpenAIResponse | null;

    if (!response.ok) {
      throw new Error(body?.error?.message ?? "OpenAI document extraction failed.");
    }

    const outputText = body?.output_text ?? extractOutputText(body);
    const parsed = parseExtractionJson(outputText);

    return {
      provider: "openai",
      text: parsed.text,
      fields: parsed.fields,
      confidence: parsed.confidence,
      warnings: parsed.warnings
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
  const provider = process.env.CLAIMPILOT_OCR_PROVIDER ?? "mock";

  if (provider === "mock") {
    return new MockDocumentExtractionProvider();
  }

  if (provider === "openai") {
    return new OpenAIDocumentExtractionProvider();
  }

  return new ProductionDocumentExtractionProviderPlaceholder();
}

type OpenAIResponse = {
  output_text?: string;
  output?: Array<{
    content?: Array<{
      text?: string;
    }>;
  }>;
  error?: {
    message?: string;
  };
};

function extractOutputText(body: OpenAIResponse | null) {
  return body?.output?.flatMap((item) => item.content ?? []).map((content) => content.text ?? "").join("\n").trim() ?? "";
}

function parseExtractionJson(outputText: string) {
  const fallback = {
    text: outputText,
    fields: {},
    confidence: 0.55,
    warnings: outputText ? ["OpenAI response was not strict JSON; stored raw extracted text."] : ["No text was extracted."]
  };

  if (!outputText) {
    return fallback;
  }

  const jsonMatch = outputText.match(/\{[\s\S]*\}/);

  if (!jsonMatch) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]) as Partial<DocumentExtractionResult>;

    return {
      text: typeof parsed.text === "string" ? parsed.text : outputText,
      fields: isFieldsObject(parsed.fields) ? parsed.fields : {},
      confidence: typeof parsed.confidence === "number" ? parsed.confidence : 0.65,
      warnings: Array.isArray(parsed.warnings) ? parsed.warnings.filter((item): item is string => typeof item === "string") : []
    };
  } catch {
    return fallback;
  }
}

function isFieldsObject(value: unknown): value is DocumentExtractionResult["fields"] {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
