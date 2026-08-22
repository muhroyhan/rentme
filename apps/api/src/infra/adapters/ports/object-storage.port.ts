// §2.1.6 — MVP adapter: Cloudflare R2 / Supabase Storage, REAL (not a mock),
// per C6 (free-tier, no AWS). TODO(S1/S2 — first file upload flows, e.g. KTP
// photo, item photos): real adapter behind this interface.
export interface UploadRequest {
  key: string;
  contentType: string;
  body: Buffer;
}

export interface ObjectStorage {
  upload(request: UploadRequest): Promise<{ url: string }>;
  delete(key: string): Promise<void>;
}
