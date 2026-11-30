export interface ParsedYouTube {
  videoId: string | null;
  embedUrl: string | null;
  thumbnailUrl: string | null;
}

export function parseYouTubeUrl(rawUrl: string): ParsedYouTube {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { videoId: null, embedUrl: null, thumbnailUrl: null };
  }

  let videoId: string | null = null;

  try {
    const normalized =
      trimmed.startsWith('http://') || trimmed.startsWith('https://')
        ? trimmed
        : `https://${trimmed}`;
    const url = new URL(normalized);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0];
      if (seg) videoId = seg;
    } else if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      if (url.pathname === '/watch') {
        videoId = url.searchParams.get('v');
      } else if (url.pathname.startsWith('/shorts/')) {
        videoId = url.pathname.split('/')[2] || null;
      } else if (url.pathname.startsWith('/embed/')) {
        videoId = url.pathname.split('/')[2] || null;
      } else if (url.pathname.startsWith('/live/')) {
        videoId = url.pathname.split('/')[2] || null;
      }
    }
  } catch {
    // Fallback regex extraction if URL constructor fails
    const match = trimmed.match(
      /(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/
    );
    if (match?.[1]) {
      videoId = match[1];
    }
  }

  if (videoId) {
    // Strip unexpected trailing characters
    const cleanId = videoId.replace(/[^A-Za-z0-9_-]/g, '');
    if (cleanId.length >= 6) {
      return {
        videoId: cleanId,
        embedUrl: `https://www.youtube.com/embed/${cleanId}?rel=0`,
        thumbnailUrl: `https://img.youtube.com/vi/${cleanId}/hqdefault.jpg`,
      };
    }
  }

  return { videoId: null, embedUrl: null, thumbnailUrl: null };
}
