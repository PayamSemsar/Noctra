/**
 * Storage abstraction for Noctra.
 *
 * Provides a unified interface for storing and retrieving chapter page
 * images. In development, uses the local filesystem. In production,
 * uses an S3-compatible provider (MinIO, AWS S3, Cloudflare R2, etc.).
 *
 * All objects are PRIVATE — they are never directly accessible via a
 * public URL. Protected delivery goes through the server-side image
 * endpoint which validates auth, chapter access, and applies
 * personalized watermarks.
 *
 * Changing from local to S3 requires only setting environment variables
 * — no application code changes needed.
 */
import "server-only";
import { promises as fs } from "fs";
import path from "path";

// ----------------------------------------------------------------------- //
//  Storage interface
// ----------------------------------------------------------------------- //

export interface StorageObject {
  key: string;
  buffer: Buffer;
  contentType: string;
}

export interface StorageAdapter {
  put(key: string, buffer: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
  deletePrefix(prefix: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}

// ----------------------------------------------------------------------- //
//  Local filesystem adapter (development)
// ----------------------------------------------------------------------- //

class LocalStorageAdapter implements StorageAdapter {
  constructor(private root: string) {}

  private resolve(key: string): string {
    // Prevent path traversal and sibling-prefix escapes.
    const root = path.resolve(this.root);
    const safe = path.normalize(key).replace(/^([/\\]+)|^(\.\.(\/|\\|$))+/, "");
    const full = path.join(this.root, safe);
    const rel = path.relative(root, path.resolve(full));
    if (rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
      throw new Error("Path traversal detected");
    }
    return full;
  }

  async put(key: string, buffer: Buffer, _contentType: string): Promise<void> {
    const full = this.resolve(key);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, buffer);
  }

  async get(key: string): Promise<Buffer> {
    const full = this.resolve(key);
    return fs.readFile(full);
  }

  async delete(key: string): Promise<void> {
    const full = this.resolve(key);
    try {
      await fs.unlink(full);
    } catch (e: unknown) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
  }

  async deletePrefix(prefix: string): Promise<void> {
    const dir = this.resolve(prefix);
    try {
      await fs.rm(dir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      await fs.access(this.resolve(key));
      return true;
    } catch {
      return false;
    }
  }
}

// ----------------------------------------------------------------------- //
//  S3-compatible adapter (production — MinIO, AWS S3, R2, etc.)
//  Lazy-loaded so the SDK is only required when S3 is configured.
// ----------------------------------------------------------------------- //

let _s3Adapter: StorageAdapter | null = null;

async function getS3Adapter(): Promise<StorageAdapter> {
  if (_s3Adapter) return _s3Adapter;

  // Dynamic import — avoids loading the SDK in dev mode.
  const { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand, DeleteObjectsCommand, ListObjectsV2Command, HeadObjectCommand } = await import("@aws-sdk/client-s3");

  const endpoint = process.env.S3_ENDPOINT;
  const region = process.env.S3_REGION || "us-east-1";
  const accessKey = process.env.S3_ACCESS_KEY;
  const secretKey = process.env.S3_SECRET_KEY;
  const bucket = process.env.S3_BUCKET;

  if (!endpoint || !accessKey || !secretKey || !bucket) {
    throw new Error("S3 storage configured but missing required env vars (S3_ENDPOINT, S3_ACCESS_KEY, S3_SECRET_KEY, S3_BUCKET)");
  }

  const client = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId: accessKey, secretAccessKey: secretKey },
    forcePathStyle: true, // MinIO and most S3-compatible providers
  });

  class S3Adapter implements StorageAdapter {
    async put(key: string, buffer: Buffer, contentType: string): Promise<void> {
      await client.send(new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      }));
    }

    async get(key: string): Promise<Buffer> {
      const resp = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!resp.Body) throw new Error(`Object not found: ${key}`);
      const chunks: Buffer[] = [];
      for await (const chunk of resp.Body as AsyncIterable<Uint8Array>) {
        chunks.push(Buffer.from(chunk));
      }
      return Buffer.concat(chunks);
    }

    async delete(key: string): Promise<void> {
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    }

    async deletePrefix(prefix: string): Promise<void> {
      let continuation: string | undefined;
      do {
        const list = await client.send(new ListObjectsV2Command({
          Bucket: bucket,
          Prefix: prefix,
          ContinuationToken: continuation,
        }));
        if (list.Contents && list.Contents.length > 0) {
          await client.send(new DeleteObjectsCommand({
            Bucket: bucket,
            Delete: {
              Objects: list.Contents.map((o) => ({ Key: o.Key })),
            },
          }));
        }
        continuation = list.IsTruncated ? list.NextContinuationToken : undefined;
      } while (continuation);
    }

    async exists(key: string): Promise<boolean> {
      try {
        await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        return true;
      } catch {
        return false;
      }
    }
  }

  _s3Adapter = new S3Adapter();
  return _s3Adapter;
}

// ----------------------------------------------------------------------- //
//  Singleton — picks the right adapter based on env
// ----------------------------------------------------------------------- //

let _adapter: StorageAdapter | null = null;

async function getAdapter(): Promise<StorageAdapter> {
  if (_adapter) return _adapter;

  if (process.env.S3_ENDPOINT) {
    _adapter = await getS3Adapter();
  } else {
    // Local filesystem fallback (development)
    const root = process.env.STORAGE_ROOT || path.join(process.cwd(), ".storage");
    _adapter = new LocalStorageAdapter(root);
  }
  return _adapter;
}

// ----------------------------------------------------------------------- //
//  Public API
// ----------------------------------------------------------------------- //

export async function putObject(key: string, buffer: Buffer, contentType: string): Promise<void> {
  const adapter = await getAdapter();
  await adapter.put(key, buffer, contentType);
}

export async function getObject(key: string): Promise<Buffer> {
  const adapter = await getAdapter();
  return adapter.get(key);
}

export async function deleteObject(key: string): Promise<void> {
  const adapter = await getAdapter();
  await adapter.delete(key);
}

export async function deletePrefix(prefix: string): Promise<void> {
  const adapter = await getAdapter();
  await adapter.deletePrefix(prefix);
}

export async function objectExists(key: string): Promise<boolean> {
  const adapter = await getAdapter();
  return adapter.exists(key);
}

// Key format: chapters/{mangaId}/{chapterId}/page-{pageNumber}.webp
export function pageStorageKey(mangaId: string, chapterId: string, pageNumber: number, format: string): string {
  return `chapters/${mangaId}/${chapterId}/page-${pageNumber}.${format}`;
}

export function chapterStoragePrefix(mangaId: string, chapterId: string): string {
  return `chapters/${mangaId}/${chapterId}`;
}
