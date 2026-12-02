const baseUrl = import.meta.env.BASE_URL;

function staticAsset(path: string): string {
  return `${baseUrl}${path.replace(/^\/+/, '')}`;
}

/** Media is always requested through the same-origin /s3 reverse proxy. */
function mediaProxyUrl(path: string): string {
  return `/s3${path}`;
}

export const DEFAULT_IMAGE = staticAsset('assets/default-service-image.png');
export const DEFAULT_VIDEO = staticAsset('assets/default-service-video.mp4');

function proxyStorageUrl(source?: string | null): string | null {
  if (!source?.trim()) return null;
  if (source.startsWith('/s3/')) {
    return source;
  }
  if (source.startsWith('/assets/')) return staticAsset(source);

  // API DTOs contain MinIO absolute URLs. Route them through Node/Vite so the
  // browser uses HTTPS to the laptop, never HTTP MinIO directly.
  if (/^https?:\/\//i.test(source)) {
    try {
      const parsed = new URL(source);
      return mediaProxyUrl(`${parsed.pathname}${parsed.search}`);
    } catch {
      return source;
    }
  }
  if (source.startsWith('/')) return mediaProxyUrl(source);
  return source;
}

export function getImageSource(source?: string | null): string {
  return proxyStorageUrl(source) ?? DEFAULT_IMAGE;
}

export function getVideoSource(source?: string | null): string {
  return proxyStorageUrl(source) ?? DEFAULT_VIDEO;
}
