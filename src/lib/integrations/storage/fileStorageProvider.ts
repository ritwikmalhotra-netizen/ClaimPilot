import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type FileUploadInput = {
  claimId: string;
  fieldName: string;
  fileName: string;
  mimeType: string;
  bytes: Buffer;
};

export type StoredFile = {
  provider: string;
  fileName: string;
  fileUrl: string;
  storageKey: string;
  mimeType: string;
  size: number;
};

export type FileStorageProvider = {
  uploadFile(input: FileUploadInput): Promise<StoredFile>;
};

export class LocalFileStorageProvider implements FileStorageProvider {
  async uploadFile(input: FileUploadInput): Promise<StoredFile> {
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });

    const storageKey = `${input.claimId}-${input.fieldName}-${slugify(input.fileName)}`;
    const filePath = path.join(uploadDir, storageKey);
    await writeFile(filePath, input.bytes);

    return {
      provider: "local",
      fileName: input.fileName,
      fileUrl: `/uploads/${storageKey}`,
      storageKey,
      mimeType: input.mimeType,
      size: input.bytes.byteLength
    };
  }
}

export class ObjectStorageProviderPlaceholder implements FileStorageProvider {
  async uploadFile(_input: FileUploadInput): Promise<StoredFile> {
    void _input;

    if (!process.env.STORAGE_BUCKET) {
      throw new Error("STORAGE_BUCKET is required when CLAIMPILOT_STORAGE_PROVIDER is not local.");
    }

    throw new Error(
      "Production file storage is not implemented yet. Replace ObjectStorageProviderPlaceholder with S3, GCS, Azure Blob, UploadThing, or another storage provider."
    );
  }
}

export function getFileStorageProvider(): FileStorageProvider {
  if ((process.env.CLAIMPILOT_STORAGE_PROVIDER ?? "local") === "local") {
    return new LocalFileStorageProvider();
  }

  return new ObjectStorageProviderPlaceholder();
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
