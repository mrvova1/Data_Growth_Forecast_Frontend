export const DEFAULT_IMAGE = '/assets/default-service-image.png';
export const DEFAULT_VIDEO = '/assets/default-service-video.mp4';

function proxyStorageUrl(source?: string | null): string | null {
  if (!source?.trim()) return null;
  if (source.startsWith('/s3/')) return source;

  // All media URLs in this project refer to MinIO; route absolute and bucket-relative
  // addresses through Vite so the browser only talks to the React origin.
  if (/^https?:\/\//i.test(source)) {
    try {
      const parsed = new URL(source);
      return `/s3${parsed.pathname}${parsed.search}`;
    } catch {
      return source;
    }
  }
  if (source.startsWith('/') && !source.startsWith('/assets/')) {
    return `/s3${source}`;
  }
  return source;
}

export function getImageSource(source?: string | null): string {
  return proxyStorageUrl(source) ?? DEFAULT_IMAGE;
}

export function getVideoSource(source?: string | null): string {
  return proxyStorageUrl(source) ?? DEFAULT_VIDEO;
}
