import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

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

export class S3FileStorageProvider implements FileStorageProvider {
  private client: S3Client;
  private bucket: string;
  private publicBaseUrl?: string;

  constructor() {
    const bucket = process.env.STORAGE_BUCKET;
    const region = process.env.STORAGE_REGION ?? "auto";
    const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID;
    const secretAccessKey = process.env.STORAGE_SECRET_ACCESS_KEY;

    if (!bucket || !accessKeyId || !secretAccessKey) {
      throw new Error("STORAGE_BUCKET, STORAGE_ACCESS_KEY_ID, and STORAGE_SECRET_ACCESS_KEY are required for S3 storage.");
    }

    this.bucket = bucket;
    this.publicBaseUrl = process.env.STORAGE_PUBLIC_BASE_URL?.replace(/\/$/, "");
    this.client = new S3Client({
      region,
      endpoint: process.env.STORAGE_ENDPOINT || undefined,
      forcePathStyle: Boolean(process.env.STORAGE_ENDPOINT),
      credentials: {
        accessKeyId,
        secretAccessKey
      }
    });
  }

  async uploadFile(input: FileUploadInput): Promise<StoredFile> {
    const storageKey = `claims/${input.claimId}/${input.fieldName}-${Date.now()}-${slugify(input.fileName)}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
        Body: input.bytes,
        ContentType: input.mimeType
      })
    );

    return {
      provider: "s3",
      fileName: input.fileName,
      fileUrl: this.publicBaseUrl ? `${this.publicBaseUrl}/${storageKey}` : `s3://${this.bucket}/${storageKey}`,
      storageKey,
      mimeType: input.mimeType,
      size: input.bytes.byteLength
    };
  }
}

export function getFileStorageProvider(): FileStorageProvider {
  const provider = process.env.CLAIMPILOT_STORAGE_PROVIDER ?? "local";

  if (provider === "local") {
    return new LocalFileStorageProvider();
  }

  if (provider === "s3" || provider === "r2") {
    return new S3FileStorageProvider();
  }

  return new ObjectStorageProviderPlaceholder();
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
