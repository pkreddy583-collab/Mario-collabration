import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ChevronRight,
  Download,
  ExternalLink,
  File as FileIcon,
  FileText,
  Film,
  Folder,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  DriveAuthError,
  fetchDriveFileBlob,
  formatBytes,
  friendlyMimeLabel,
  isFolder,
  isImageFile,
  isVideoFile,
  listFolderContents,
  rankBirthdayFolder,
  searchDriveFiles,
  searchMatchingFolders,
  type DriveItem,
} from '../services/googleDriveApi';
import {
  clearAccessToken,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from '../services/googleDriveAuth';

interface Breadcrumb {
  id: string;
  name: string;
}

interface BirthdayDriveViewProps {
  onBackToLobby: () => void;
  onImportHtmlGame?: (fileName: string, html: string) => void;
}

function GoogleSignInButton({
  onClick,
  disabled,
  loading,
}: {
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group inline-flex min-h-[46px] items-center justify-center gap-3 rounded-full border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 shadow-md transition hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <Loader2 className="h-5 w-5 animate-spin text-slate-600" />
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 48 48"
          className="h-5 w-5 shrink-0"
          aria-hidden="true"
        >
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
        </svg>
      )}
      <span>{loading ? 'Connecting…' : 'Sign in with Google'}</span>
    </button>
  );
}

function ItemTypeIcon({ item, className }: { item: DriveItem; className?: string }) {
  if (isFolder(item)) return <Folder className={className} />;
  if (isImageFile(item)) return <ImageIcon className={className} />;
  if (isVideoFile(item)) return <Film className={className} />;
  if (
    item.mimeType === 'application/pdf' ||
    item.mimeType === 'application/vnd.google-apps.document'
  ) {
    return <FileText className={className} />;
  }
  return <FileIcon className={className} />;
}

function isHtmlGameFile(item: DriveItem): boolean {
  const lower = item.name.toLowerCase();
  return (
    item.mimeType === 'text/html' ||
    lower.endsWith('.html') ||
    lower.endsWith('.htm')
  );
}

export const BirthdayDriveView: React.FC<BirthdayDriveViewProps> = ({
  onBackToLobby,
  onImportHtmlGame,
}) => {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [matchedFolders, setMatchedFolders] = useState<DriveItem[]>([]);
  const [breadcrumbs, setBreadcrumbs] = useState<Breadcrumb[]>([{ id: 'root', name: 'My Drive' }]);
  const [items, setItems] = useState<DriveItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState<string | null>(null);

  const [previewItem, setPreviewItem] = useState<DriveItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const previewUrlRef = useRef<string | null>(null);
  const hasAutoLoadedRef = useRef(false);

  const revokePreviewUrl = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
  }, []);

  useEffect(() => {
    return () => {
      revokePreviewUrl();
    };
  }, [revokePreviewUrl]);

  const handleAuthExpired = useCallback(() => {
    clearAccessToken();
    setToken(null);
    setUser(null);
    setNeedsAuth(true);
    setAuthNotice('Your Google Drive session expired. Please sign in again to continue.');
  }, []);

  const loadFolder = useCallback(
    async (accessToken: string, folderId: string, nextCrumbs?: Breadcrumb[]) => {
      setIsLoading(true);
      setErrorMsg(null);
      setActiveSearchQuery(null);
      try {
        const list = await listFolderContents(accessToken, folderId);
        setItems(list);
        if (nextCrumbs) setBreadcrumbs(nextCrumbs);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          handleAuthExpired();
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load Google Drive folder.');
        }
      } finally {
        setIsLoading(false);
      }
    },
    [handleAuthExpired]
  );

  const bootstrapDrive = useCallback(
    async (accessToken: string) => {
      setIsLoading(true);
      setErrorMsg(null);
      setActiveSearchQuery(null);
      try {
        const folders = await searchMatchingFolders(accessToken, [
          'birthy',
          'birthday',
          'accessories',
          'birth',
        ]);
        const sorted = [...folders].sort((a, b) => rankBirthdayFolder(b) - rankBirthdayFolder(a));
        setMatchedFolders(sorted);

        if (sorted.length > 0) {
          const target = sorted[0];
          const list = await listFolderContents(accessToken, target.id);
          setItems(list);
          setBreadcrumbs([
            { id: 'root', name: 'My Drive' },
            { id: target.id, name: target.name },
          ]);
        } else {
          const rootList = await listFolderContents(accessToken, 'root');
          setItems(rootList);
          setBreadcrumbs([{ id: 'root', name: 'My Drive' }]);
        }
      } catch (err) {
        if (err instanceof DriveAuthError) {
          handleAuthExpired();
        } else {
          setErrorMsg(
            err instanceof Error ? err.message : 'Could not access your Google Drive files.'
          );
        }
      } finally {
        setIsLoading(false);
      }
    },
    [handleAuthExpired]
  );

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        if (!hasAutoLoadedRef.current) {
          hasAutoLoadedRef.current = true;
          void bootstrapDrive(accessToken);
        }
      },
      () => {
        hasAutoLoadedRef.current = false;
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [bootstrapDrive]);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setToken(result.accessToken);
      setUser(result.user);
      setNeedsAuth(false);
      hasAutoLoadedRef.current = true;
      await bootstrapDrive(result.accessToken);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.';
      setAuthNotice(msg);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    revokePreviewUrl();
    setPreviewItem(null);
    setItems([]);
    setMatchedFolders([]);
    hasAutoLoadedRef.current = false;
    await logoutGoogle();
  };

  const handleOpenFolder = (folder: DriveItem) => {
    if (!token) return;
    const nextCrumbs = activeSearchQuery
      ? [
          { id: 'root', name: 'My Drive' },
          { id: folder.id, name: folder.name },
        ]
      : [...breadcrumbs, { id: folder.id, name: folder.name }];
    void loadFolder(token, folder.id, nextCrumbs);
  };

  const handleSelectMatchedFolder = (folder: DriveItem) => {
    if (!token) return;
    void loadFolder(token, folder.id, [
      { id: 'root', name: 'My Drive' },
      { id: folder.id, name: folder.name },
    ]);
  };

  const handleBreadcrumbClick = (index: number) => {
    if (!token) return;
    const target = breadcrumbs[index];
    const nextCrumbs = breadcrumbs.slice(0, index + 1);
    void loadFolder(token, target.id, nextCrumbs);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const trimmed = searchInput.trim();
    if (!trimmed) {
      const current = breadcrumbs[breadcrumbs.length - 1] ?? { id: 'root', name: 'My Drive' };
      await loadFolder(token, current.id);
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    setActiveSearchQuery(trimmed);
    try {
      const results = await searchDriveFiles(token, trimmed);
      setItems(results);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        handleAuthExpired();
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Search failed.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = () => {
    if (!token) return;
    if (activeSearchQuery) {
      void (async () => {
        setIsLoading(true);
        setErrorMsg(null);
        try {
          const results = await searchDriveFiles(token, activeSearchQuery);
          setItems(results);
        } catch (err) {
          if (err instanceof DriveAuthError) handleAuthExpired();
          else setErrorMsg(err instanceof Error ? err.message : 'Unable to refresh search.');
        } finally {
          setIsLoading(false);
        }
      })();
      return;
    }
    const current = breadcrumbs[breadcrumbs.length - 1] ?? { id: 'root', name: 'My Drive' };
    void loadFolder(token, current.id);
  };

  const handleOpenPreview = async (item: DriveItem) => {
    if (!token || !isImageFile(item)) return;
    revokePreviewUrl();
    setPreviewItem(item);
    setPreviewError(null);
    setPreviewLoading(true);
    try {
      const blob = await fetchDriveFileBlob(token, item.id);
      const url = URL.createObjectURL(blob);
      previewUrlRef.current = url;
      setPreviewUrl(url);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setPreviewItem(null);
        handleAuthExpired();
      } else {
        setPreviewError(err instanceof Error ? err.message : 'Could not load image preview.');
      }
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownload = async (item: DriveItem) => {
    if (!token) return;
    setDownloadingId(item.id);
    try {
      const blob = await fetchDriveFileBlob(token, item.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      if (err instanceof DriveAuthError) handleAuthExpired();
      else setErrorMsg(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleImportHtml = async (item: DriveItem) => {
    if (!token || !onImportHtmlGame) return;
    setDownloadingId(item.id);
    setErrorMsg(null);
    try {
      const blob = await fetchDriveFileBlob(token, item.id);
      const html = await blob.text();
      onImportHtmlGame(item.name, html);
    } catch (err) {
      if (err instanceof DriveAuthError) handleAuthExpired();
      else setErrorMsg(err instanceof Error ? err.message : 'Could not import game file.');
    } finally {
      setDownloadingId(null);
    }
  };

  const currentFolderId = breadcrumbs[breadcrumbs.length - 1]?.id ?? 'root';

  if (isCheckingAuth) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-950 p-6">
        <div className="flex items-center gap-3 text-slate-300">
          <Loader2 className="h-6 w-6 animate-spin text-amber-300" />
          <span className="text-sm font-medium">Checking Google Drive connection…</span>
        </div>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <div className="flex h-full w-full items-center justify-center overflow-y-auto bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 p-6 select-text">
        <div className="w-full max-w-md rounded-3xl border border-white/12 bg-slate-900/90 p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/35 bg-amber-400/15 text-amber-300">
            <HardDrive className="h-8 w-8" />
          </div>
          <h1 className="font-display mt-5 text-2xl font-extrabold tracking-tight text-white">
            Birthday Folder in Google Drive
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
            Sign in with Google to find, browse, preview, and download files inside your{' '}
            <span className="font-semibold text-amber-300">Birthy / Birthday Accessories</span>{' '}
            folder in Google Drive (read-only access).
          </p>

          {authNotice && (
            <div className="mt-4 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-left text-xs text-rose-200">
              {authNotice}
            </div>
          )}

          <div className="mt-6 flex flex-col items-center gap-3">
            <GoogleSignInButton
              onClick={handleLogin}
              disabled={isLoggingIn}
              loading={isLoggingIn}
            />
            <button
              type="button"
              onClick={onBackToLobby}
              className="mt-1 text-xs font-medium text-slate-400 transition hover:text-white"
            >
              Return to Arcade Lobby
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-slate-950 text-white select-text">
      {/* Top Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-slate-900/80 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-400/15 text-amber-300">
            <HardDrive className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display truncate text-base font-bold text-white sm:text-lg">
              Google Drive — Birthday Folder
            </h1>
            {user?.email && (
              <p className="truncate text-[11px] text-slate-400">{user.email}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <form onSubmit={handleSearch} className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Drive files…"
              className="h-9 w-44 rounded-xl border border-white/15 bg-slate-950/80 pl-9 pr-8 text-xs text-white placeholder-slate-500 outline-none focus:border-amber-400/60 sm:w-60 sm:text-sm"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  if (token && activeSearchQuery) {
                    const current = breadcrumbs[breadcrumbs.length - 1] ?? {
                      id: 'root',
                      name: 'My Drive',
                    };
                    void loadFolder(token, current.id);
                  }
                }}
                aria-label="Clear search"
                className="absolute right-2 rounded p-0.5 text-slate-400 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            title="Refresh folder"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-200 transition hover:border-amber-400/50 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out of Google Drive"
            className="flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900 px-3 text-xs font-semibold text-slate-200 transition hover:border-rose-400/50 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>

      {/* Matched Birthday / Accessories Folder Shortcuts */}
      {matchedFolders.length > 0 && (
        <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-white/8 bg-slate-950/80 px-4 py-2 sm:px-6">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Found:
          </span>
          {matchedFolders.map((folder) => {
            const active = !activeSearchQuery && currentFolderId === folder.id;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => handleSelectMatchedFolder(folder)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? 'border-amber-400/60 bg-amber-400/20 text-amber-200'
                    : 'border-white/12 bg-slate-900 text-slate-200 hover:border-white/30'
                }`}
              >
                <Folder className="h-3.5 w-3.5 text-amber-300" />
                <span>{folder.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Breadcrumbs */}
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-white/8 px-4 py-2 text-xs text-slate-300 sm:px-6">
        {activeSearchQuery ? (
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Search results for</span>
            <span className="font-semibold text-amber-300">&ldquo;{activeSearchQuery}&rdquo;</span>
            <button
              type="button"
              onClick={() => {
                setSearchInput('');
                if (token) {
                  const current = breadcrumbs[breadcrumbs.length - 1] ?? {
                    id: 'root',
                    name: 'My Drive',
                  };
                  void loadFolder(token, current.id);
                }
              }}
              className="ml-2 font-semibold text-cyan-300 hover:underline"
            >
              Back to folder
            </button>
          </div>
        ) : (
          breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={`${crumb.id}-${idx}`}>
                {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />}
                <button
                  type="button"
                  onClick={() => handleBreadcrumbClick(idx)}
                  className={`shrink-0 rounded px-1.5 py-0.5 transition ${
                    isLast
                      ? 'font-bold text-amber-300'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {crumb.name}
                </button>
              </React.Fragment>
            );
          })
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        {errorMsg && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={handleRefresh}
              className="rounded-lg bg-rose-500/25 px-3 py-1 text-xs font-bold text-white hover:bg-rose-500/40"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-2xl border border-white/8 bg-slate-900/70 p-3"
              >
                <div className="h-24 w-full rounded-xl bg-slate-800/80" />
                <div className="mt-3 h-3 w-3/4 rounded bg-slate-800/80" />
                <div className="mt-2 h-2.5 w-1/2 rounded bg-slate-800/60" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-slate-900/40 p-8 text-center">
            <Folder className="h-12 w-12 text-slate-500" />
            <h2 className="mt-3 text-base font-bold text-white">
              {activeSearchQuery ? 'No matching files found' : 'This folder is empty'}
            </h2>
            <p className="mt-1 max-w-sm text-xs text-slate-400">
              {activeSearchQuery
                ? 'Try a different keyword like "Birthy", "Birthday", or "Accessories".'
                : 'No files or subfolders were found here in your Google Drive.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {items.map((item) => {
              const folder = isFolder(item);
              const image = isImageFile(item);
              const sizeLabel = formatBytes(item.size);
              const typeLabel = friendlyMimeLabel(item.mimeType);

              return (
                <div
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/75 transition hover:border-amber-400/45 hover:bg-slate-900"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (folder) handleOpenFolder(item);
                      else if (image) void handleOpenPreview(item);
                    }}
                    className={`relative flex h-32 w-full items-center justify-center overflow-hidden bg-slate-950/60 ${
                      folder || image ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    {image && item.thumbnailLink ? (
                      <img
                        src={item.thumbnailLink}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <ItemTypeIcon
                        item={item}
                        className={`h-11 w-11 ${
                          folder
                            ? 'text-amber-300'
                            : image
                            ? 'text-cyan-300'
                            : isVideoFile(item)
                            ? 'text-purple-300'
                            : 'text-slate-400'
                        }`}
                      />
                    )}
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white" title={item.name}>
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {typeLabel}
                        {sizeLabel ? ` · ${sizeLabel}` : ''}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5">
                      {folder ? (
                        <button
                          type="button"
                          onClick={() => handleOpenFolder(item)}
                          className="flex-1 rounded-lg bg-amber-400/15 py-1.5 text-[11px] font-bold text-amber-200 transition hover:bg-amber-400/25"
                        >
                          Open
                        </button>
                      ) : (
                        <>
                          {isHtmlGameFile(item) && onImportHtmlGame && (
                            <button
                              type="button"
                              onClick={() => void handleImportHtml(item)}
                              disabled={downloadingId === item.id}
                              className="flex-1 rounded-lg bg-emerald-500/20 py-1.5 text-[11px] font-bold text-emerald-200 transition hover:bg-emerald-500/35 disabled:opacity-50"
                            >
                              {downloadingId === item.id ? 'Importing…' : 'Add Card'}
                            </button>
                          )}
                          {image && (
                            <button
                              type="button"
                              onClick={() => void handleOpenPreview(item)}
                              className="flex-1 rounded-lg bg-cyan-500/15 py-1.5 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/25"
                            >
                              View
                            </button>
                          )}
                          {!item.mimeType.startsWith('application/vnd.google-apps.') && (
                            <button
                              type="button"
                              onClick={() => void handleDownload(item)}
                              disabled={downloadingId === item.id}
                              title="Download file"
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-slate-800 text-slate-200 transition hover:border-amber-400/50 hover:text-white disabled:opacity-50"
                            >
                              {downloadingId === item.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                          {item.webViewLink && (
                            <a
                              href={item.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open in Google Drive"
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-slate-800 text-slate-200 transition hover:border-amber-400/50 hover:text-white"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Image Preview Modal */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
              <p className="truncate text-sm font-bold text-white">{previewItem.name}</p>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleDownload(previewItem)}
                  disabled={downloadingId === previewItem.id}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-400 px-3 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
                {previewItem.webViewLink && (
                  <a
                    href={previewItem.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-800 px-3 text-xs font-semibold text-white hover:bg-slate-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Drive
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    revokePreviewUrl();
                    setPreviewItem(null);
                  }}
                  aria-label="Close preview"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-950/70 p-4">
              {previewLoading ? (
                <Loader2 className="h-8 w-8 animate-spin text-amber-300" />
              ) : previewError ? (
                <p className="text-sm text-rose-300">{previewError}</p>
              ) : previewUrl ? (
                <img
                  src={previewUrl}
                  alt={previewItem.name}
                  className="max-h-[75vh] w-auto rounded-xl object-contain"
                />
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
