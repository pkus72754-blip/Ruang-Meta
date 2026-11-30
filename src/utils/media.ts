export interface ParsedPdfOrDrive {
  isValidUrl: boolean;
  isGoogleDrive: boolean;
  driveFileId: string | null;
  embedUrl: string;
  openUrl: string;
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
 * into direct embeddable /preview URLs, or normalizes direct PDF URLs.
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

    if (host === 'drive.google.com') {
      // Pattern 1: /file/d/{id}/view or /file/d/{id}/edit or /file/d/{id}/preview
      const fileMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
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

      // Pattern 2: /open?id={id} or /uc?id={id}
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
        /\/(document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/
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
