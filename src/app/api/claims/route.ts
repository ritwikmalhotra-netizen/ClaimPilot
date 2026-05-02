import { NextResponse } from "next/server";
import { ClaimDocumentType, type Prisma } from "@prisma/client";
import { runWarrantyAgent } from "@/lib/agent/warrantyAgent";
import { requireApiUser } from "@/lib/auth/guards";
import { canCreateClaim } from "@/lib/billing/planGate";
import { prisma } from "@/lib/db/prisma";
import { newClaimSchema } from "@/lib/validation/claim";
import { analyzeAndPersistClaim } from "@/lib/agent/persistAgentRun";
import { getDocumentExtractionProvider, getFileStorageProvider } from "@/lib/integrations";
import type { DocumentKind } from "@/lib/agent/types";

const documentFields: Array<{
  field: string;
  type: ClaimDocumentType;
}> = [
  { field: "invoice", type: "INVOICE" },
  { field: "warrantyCard", type: "WARRANTY_CARD" },
  { field: "productPhotos", type: "PRODUCT_PHOTO" },
  { field: "serviceMessage", type: "SERVICE_MESSAGE" }
];

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (!auth.user) return auth.response;
  const user = auth.user;
  const gate = canCreateClaim({
    tier: user.plan.tier,
    claimCount: user._count.claims
  });

  if (!gate.allowed) {
    return NextResponse.json({ error: gate.reason }, { status: 403 });
  }

  const formData = await request.formData();
  const raw = Object.fromEntries(formData.entries());

  const parsed = newClaimSchema.safeParse({
    productName: raw.productName,
    brand: raw.brand,
    brandSupportEmail: emptyToNull(raw.brandSupportEmail),
    category: raw.category,
    purchaseDate: raw.purchaseDate,
    warrantyDurationMonths: raw.warrantyDurationMonths,
    invoiceNumber: emptyToNull(raw.invoiceNumber),
    issueDescription: raw.issueDescription,
    preferredResolution: raw.preferredResolution,
    sellerPlatform: emptyToNull(raw.sellerPlatform),
    serviceCenterResponse: emptyToNull(raw.serviceCenterResponse)
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please fix the highlighted fields.",
        issues: parsed.error.flatten().fieldErrors
      },
      { status: 400 }
    );
  }

  const quickAnalysis = runWarrantyAgent({
    ...parsed.data,
    documents: documentFields
      .filter(({ field }) => {
        const file = formData.get(field);
        return file instanceof File && file.size > 0;
      })
      .map(({ type }) => type as DocumentKind)
  });

  const claim = await prisma.claim.create({
    data: {
      userId: user.id,
      productName: parsed.data.productName,
      brand: parsed.data.brand,
      brandSupportEmail: parsed.data.brandSupportEmail,
      category: parsed.data.category,
      purchaseDate: parsed.data.purchaseDate,
      warrantyDurationMonths: parsed.data.warrantyDurationMonths,
      invoiceNumber: parsed.data.invoiceNumber,
      issueDescription: parsed.data.issueDescription,
      preferredResolution: parsed.data.preferredResolution,
      sellerPlatform: parsed.data.sellerPlatform,
      serviceCenterResponse: parsed.data.serviceCenterResponse,
      status: "ANALYZING",
      warrantyEligibilityEstimate: quickAnalysis.eligibility.label,
      missingDocuments: quickAnalysis.missingDocuments as unknown as Prisma.InputJsonValue,
      riskFlags: quickAnalysis.riskFlags as unknown as Prisma.InputJsonValue,
      timelineEvents: {
        create: {
          title: "Claim case created",
          description: "The consumer details and available files were captured.",
          type: "intake"
        }
      }
    }
  });

  await saveUploadedFiles(claim.id, formData);
  await analyzeAndPersistClaim(claim.id, user.plan.tier);

  return NextResponse.json({ claimId: claim.id });
}

async function saveUploadedFiles(claimId: string, formData: FormData) {
  const storageProvider = getFileStorageProvider();
  const extractionProvider = getDocumentExtractionProvider();

  for (const { field, type } of documentFields) {
    const file = formData.get(field);

    if (!(file instanceof File) || file.size === 0) {
      continue;
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const storedFile = await storageProvider.uploadFile({
      claimId,
      fieldName: field,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      bytes
    });

    await prisma.claimDocument.create({
      data: {
        claimId,
        type,
        fileName: storedFile.fileName,
        fileUrl: storedFile.fileUrl,
        mimeType: storedFile.mimeType,
        size: storedFile.size
      }
    });

    try {
      const extraction = await extractionProvider.extractDocument({
        claimId,
        documentType: type,
        fileName: storedFile.fileName,
        fileUrl: storedFile.fileUrl,
        mimeType: storedFile.mimeType,
        bytes
      });

      await prisma.timelineEvent.create({
        data: {
          claimId,
          title: `${typeLabel(type)} processed`,
          description:
            extraction.provider === "mock"
              ? extraction.warnings[0] ?? "Mock OCR skipped for local development."
              : `Document extraction completed with ${Math.round(extraction.confidence * 100)}% confidence.`,
          type: "document"
        }
      });
    } catch (error) {
      await prisma.timelineEvent.create({
        data: {
          claimId,
          title: `${typeLabel(type)} uploaded`,
          description: `The file was stored, but document extraction did not complete: ${error instanceof Error ? error.message : "Unknown error"}`,
          type: "document"
        }
      });
    }
  }
}

function emptyToNull(value: FormDataEntryValue | undefined) {
  if (typeof value !== "string") return null;
  return value.trim() ? value.trim() : null;
}

function typeLabel(type: ClaimDocumentType) {
  const labels: Record<ClaimDocumentType, string> = {
    INVOICE: "Invoice",
    WARRANTY_CARD: "Warranty card",
    PRODUCT_PHOTO: "Product photo",
    SERVICE_MESSAGE: "Service message",
    OTHER: "Supporting document"
  };

  return labels[type];
}
