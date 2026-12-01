import { parseYouTubeUrl } from './youtube';

export interface ParsedPdfOrDrive {
  isValidUrl: boolean;
  isGoogleDrive: boolean;
  driveFileId: string | null;
  embedUrl: string;
  openUrl: string;
}

export type VideoSourceKind =
  | 'youtube'
  | 'gdrive'
  | 'direct-video'
  | 'external'
  | 'none';

export interface ParsedVideoSource {
  kind: VideoSourceKind;
  isValid: boolean;
  videoId: string | null;
  embedUrl: string | null;
  directVideoUrl: string | null;
  openUrl: string | null;
  thumbnailUrl: string | null;
}

/**
 * Sanitizes a user-provided URL and ensures only http/https protocols are allowed.
 */
export function normalizeSafeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  const withProtocol =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * Converts Google Drive sharing links (e.g. drive.google.com/file/d/ID/view)
 * into direct embeddable /preview URLs, or normalizes direct PDF/file URLs.
 */
export function parsePdfOrDriveUrl(rawUrl: string): ParsedPdfOrDrive {
  const safeUrl = normalizeSafeUrl(rawUrl);
  if (!safeUrl) {
    return {
      isValidUrl: false,
      isGoogleDrive: false,
      driveFileId: null,
      embedUrl: '',
      openUrl: '',
    };
  }

  try {
    const url = new URL(safeUrl);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (
      host === 'drive.google.com' ||
      host === 'drive.usercontent.google.com'
    ) {
      // Pattern 1: /file/d/{id}/view or /file/u/0/d/{id}/view or /file/d/{id}/preview
      const fileMatch = url.pathname.match(
        /\/file\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/
      );
      if (fileMatch?.[1]) {
        const id = fileMatch[1];
        return {
          isValidUrl: true,
          isGoogleDrive: true,
          driveFileId: id,
          embedUrl: `https://drive.google.com/file/d/${id}/preview`,
          openUrl: `https://drive.google.com/file/d/${id}/view`,
        };
      }

      // Pattern 2: /open?id={id} or /uc?id={id} or /uc?export=download&id={id}
      const queryId = url.searchParams.get('id');
      if (queryId && /^[a-zA-Z0-9_-]+$/.test(queryId)) {
        return {
          isValidUrl: true,
          isGoogleDrive: true,
          driveFileId: queryId,
          embedUrl: `https://drive.google.com/file/d/${queryId}/preview`,
          openUrl: `https://drive.google.com/file/d/${queryId}/view`,
        };
      }
    }

    if (host === 'docs.google.com') {
      const docMatch = url.pathname.match(
        /\/(document|presentation|spreadsheets)\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)/
      );
      if (docMatch?.[1] && docMatch?.[2]) {
        const type = docMatch[1];
        const id = docMatch[2];
        return {
          isValidUrl: true,
          isGoogleDrive: true,
          driveFileId: id,
          embedUrl: `https://docs.google.com/${type}/d/${id}/preview`,
          openUrl: safeUrl,
        };
      }
    }

    return {
      isValidUrl: true,
      isGoogleDrive: false,
      driveFileId: null,
      embedUrl: safeUrl,
      openUrl: safeUrl,
    };
  } catch {
    return {
      isValidUrl: false,
      isGoogleDrive: false,
      driveFileId: null,
      embedUrl: '',
      openUrl: '',
    };
  }
}

/**
 * Parses a video link from YouTube, Google Drive, direct MP4/WebM/OGG/MOV URLs,
 * or general external video links.
 */
export function parseVideoSourceUrl(rawUrl: string): ParsedVideoSource {
  const safeUrl = normalizeSafeUrl(rawUrl);
  if (!safeUrl) {
    return {
      kind: 'none',
      isValid: false,
      videoId: null,
      embedUrl: null,
      directVideoUrl: null,
      openUrl: null,
      thumbnailUrl: null,
    };
  }

  const yt = parseYouTubeUrl(rawUrl);
  if (yt.videoId && yt.embedUrl) {
    return {
      kind: 'youtube',
      isValid: true,
      videoId: yt.videoId,
      embedUrl: yt.embedUrl,
      directVideoUrl: null,
      openUrl: safeUrl,
      thumbnailUrl: yt.thumbnailUrl,
    };
  }

  const drive = parsePdfOrDriveUrl(safeUrl);
  if (drive.isGoogleDrive && drive.driveFileId) {
    return {
      kind: 'gdrive',
      isValid: true,
      videoId: drive.driveFileId,
      embedUrl: drive.embedUrl,
      directVideoUrl: null,
      openUrl: drive.openUrl,
      thumbnailUrl: `https://drive.google.com/thumbnail?id=${drive.driveFileId}&sz=w800`,
    };
  }

  try {
    const pathname = new URL(safeUrl).pathname.toLowerCase();
    if (/\.(mp4|webm|ogg|m4v|mov)(\?.*)?$/i.test(pathname)) {
      return {
        kind: 'direct-video',
        isValid: true,
        videoId: null,
        embedUrl: null,
        directVideoUrl: safeUrl,
        openUrl: safeUrl,
        thumbnailUrl: null,
      };
    }
  } catch {
    // ignore
  }

  return {
    kind: 'external',
    isValid: true,
    videoId: null,
    embedUrl: null,
    directVideoUrl: null,
    openUrl: safeUrl,
    thumbnailUrl: null,
  };
}
