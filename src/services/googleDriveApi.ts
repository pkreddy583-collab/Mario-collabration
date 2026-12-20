export interface DriveItem {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  iconLink?: string;
  thumbnailLink?: string;
  webViewLink?: string;
  webContentLink?: string;
  parents?: string[];
}

export class DriveAuthError extends Error {
  constructor(message = 'Your Google Drive session expired. Please sign in again.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export const FOLDER_MIME = 'application/vnd.google-apps.folder';

const BASE_FIELDS =
  'files(id,name,mimeType,size,modifiedTime,iconLink,thumbnailLink,webViewLink,webContentLink,parents),nextPageToken';

function escapeQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function driveFetch<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    throw new DriveAuthError();
  }
  if (!res.ok) {
    let msg = `Google Drive request failed (${res.status}).`;
    try {
      const errData = (await res.json()) as { error?: { message?: string } };
      if (errData?.error?.message) msg = errData.error.message;
    } catch {
      // Keep default message
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export async function searchMatchingFolders(token: string, terms: string[]): Promise<DriveItem[]> {
  const cleaned = terms.map((t) => t.trim()).filter(Boolean);
  if (cleaned.length === 0) return [];
  const nameClause = cleaned.map((t) => `name contains '${escapeQueryValue(t)}'`).join(' or ');
  const q = `mimeType = '${FOLDER_MIME}' and trashed = false and (${nameClause})`;
  const params = new URLSearchParams({
    q,
    fields: BASE_FIELDS,
    orderBy: 'modifiedTime desc',
    pageSize: '30',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });
  const data = await driveFetch<{ files?: DriveItem[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    token
  );
  return data.files ?? [];
}

export async function listFolderContents(
  token: string,
  folderId: string
): Promise<DriveItem[]> {
  const safeId = escapeQueryValue(folderId);
  const q = `'${safeId}' in parents and trashed = false`;
  const params = new URLSearchParams({
    q,
    fields: BASE_FIELDS,
    orderBy: 'folder,name_natural',
    pageSize: '100',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });
  const data = await driveFetch<{ files?: DriveItem[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    token
  );
  return data.files ?? [];
}

export async function searchDriveFiles(token: string, queryText: string): Promise<DriveItem[]> {
  const safe = escapeQueryValue(queryText.trim());
  const q = safe
    ? `name contains '${safe}' and trashed = false`
    : `'root' in parents and trashed = false`;
  const params = new URLSearchParams({
    q,
    fields: BASE_FIELDS,
    orderBy: 'folder,modifiedTime desc',
    pageSize: '60',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });
  const data = await driveFetch<{ files?: DriveItem[] }>(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    token
  );
  return data.files ?? [];
}

export async function fetchDriveFileBlob(token: string, fileId: string): Promise<Blob> {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (res.status === 401) {
    throw new DriveAuthError();
  }
  if (!res.ok) {
    throw new Error(`Could not load file (${res.status}).`);
  }
  return res.blob();
}

export function isImageFile(item: DriveItem): boolean {
  return item.mimeType.startsWith('image/');
}

export function isVideoFile(item: DriveItem): boolean {
  return item.mimeType.startsWith('video/');
}

export function isFolder(item: DriveItem): boolean {
  return item.mimeType === FOLDER_MIME;
}

export function formatBytes(sizeStr?: string): string {
  if (!sizeStr) return '';
  const bytes = Number(sizeStr);
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function rankBirthdayFolder(folder: DriveItem): number {
  const lower = folder.name.toLowerCase();
  if (lower.includes('birthy') && lower.includes('accessor')) return 100;
  if (lower.includes('birthday') && lower.includes('accessor')) return 95;
  if (lower === 'birthy' || lower === 'birthday') return 90;
  if (lower.includes('birthy')) return 85;
  if (lower.includes('birthday')) return 80;
  if (lower.includes('accessor')) return 70;
  if (lower.includes('birth')) return 60;
  return 10;
}

export function friendlyMimeLabel(mimeType: string): string {
  if (mimeType === FOLDER_MIME) return 'Folder';
  if (mimeType.startsWith('image/')) return 'Image';
  if (mimeType.startsWith('video/')) return 'Video';
  if (mimeType.startsWith('audio/')) return 'Audio';
  if (mimeType === 'application/pdf') return 'PDF';
  if (mimeType === 'application/vnd.google-apps.document') return 'Google Doc';
  if (mimeType === 'application/vnd.google-apps.spreadsheet') return 'Google Sheet';
  if (mimeType === 'application/vnd.google-apps.presentation') return 'Google Slides';
  if (mimeType === 'application/vnd.google-apps.form') return 'Google Form';
  return 'File';
}
