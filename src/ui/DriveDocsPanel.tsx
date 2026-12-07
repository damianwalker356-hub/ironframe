import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { CPP_ENGINE_KIT_FILES, ENGINE_BUILD_PHASES } from '../blueprint/cppEngineKit';
import { buildZipBlob } from '../blueprint/zipBuilder';
import {
  createEngineBuildPlanDoc,
  DriveFileSummary,
  listDriveFiles,
  readDriveFileText,
  uploadZipToDrive,
} from '../workspace/driveDocsApi';
import {
  getCachedAccessToken,
  initGoogleAuth,
  signInWithGoogleWorkspace,
  signOutGoogleWorkspace,
} from '../workspace/googleAuth';

interface PendingWriteAction {
  kind: 'create_doc' | 'upload_zip';
  title: string;
  description: string;
}

export const DriveDocsPanel: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => getCachedAccessToken());
  const [needsAuth, setNeedsAuth] = useState<boolean>(() => !getCachedAccessToken());
  const [authBusy, setAuthBusy] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [files, setFiles] = useState<DriveFileSummary[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [selectedContent, setSelectedContent] = useState<{ title: string; text: string } | null>(
    null,
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingWriteAction | null>(null);

  useEffect(() => {
    const unsub = initGoogleAuth(
      (authedUser, accessToken) => {
        setUser(authedUser);
        setToken(accessToken);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
      },
    );
    return unsub;
  }, []);

  const fetchFiles = async (accessToken: string, query = searchQuery) => {
    setLoadingFiles(true);
    setErrorMessage(null);
    try {
      const list = await listDriveFiles(accessToken, query);
      setFiles(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load Google Drive files.';
      setErrorMessage(msg);
      if (msg.includes('401')) {
        setNeedsAuth(true);
      }
    } finally {
      setLoadingFiles(false);
    }
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setErrorMessage(null);
    try {
      const res = await signInWithGoogleWorkspace();
      setUser(res.user);
      setToken(res.accessToken);
      setNeedsAuth(false);
      await fetchFiles(res.accessToken);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOutGoogleWorkspace();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setFiles([]);
    setSelectedContent(null);
  };

  const handleInspectFile = async (file: DriveFileSummary) => {
    const activeToken = token ?? getCachedAccessToken();
    if (!activeToken) {
      setNeedsAuth(true);
      return;
    }
    setErrorMessage(null);
    setStatusMessage(`Reading "${file.name}"...`);
    try {
      const content = await readDriveFileText(activeToken, file);
      setSelectedContent(content);
      setStatusMessage(`Loaded "${content.title}" from Workspace.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to read file.');
      setStatusMessage(null);
    }
  };

  const executeConfirmedAction = async () => {
    if (!pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);

    const activeToken = token ?? getCachedAccessToken();
    if (!activeToken) {
      setNeedsAuth(true);
      return;
    }

    setErrorMessage(null);
    try {
      if (action.kind === 'create_doc') {
        setStatusMessage('Creating Google Doc...');
        const planText = [
          'IRONFRAME // SECTOR 09 — C++20 & SDL2 ENGINE BUILD PLAN',
          '',
          ...ENGINE_BUILD_PHASES.flatMap((p) => [
            `${p.phase}: ${p.title} (${p.target})`,
            ...p.deliverables.map((d) => `  - ${d}`),
            '',
          ]),
        ].join('\n');
        const created = await createEngineBuildPlanDoc(
          activeToken,
          'IRONFRAME Engine Build Plan (C++20 / SDL2)',
          planText,
        );
        setStatusMessage(`Created Google Doc "${created.title}".`);
        await fetchFiles(activeToken);
      } else {
        setStatusMessage('Uploading C++20 Engine Kit ZIP to Google Drive...');
        const blob = buildZipBlob(
          CPP_ENGINE_KIT_FILES.map((f) => ({ path: `ironframe-engine/${f.path}`, content: f.content })),
        );
        const uploaded = await uploadZipToDrive(activeToken, 'ironframe-engine-cpp20.zip', blob);
        setStatusMessage(`Saved "${uploaded.name}" to your Google Drive.`);
        await fetchFiles(activeToken);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Operation failed.');
      setStatusMessage(null);
    }
  };

  if (needsAuth) {
    return (
      <div className="p-6 bg-[#111822] border border-[#2a3647] flex flex-col items-start gap-4">
        <div>
          <h3 className="font-tactical font-bold text-base uppercase text-[#f8fafc]">
            Google Drive &amp; Google Docs Design Pipeline
          </h3>
          <p className="text-xs text-[#b6c4d6] mt-1 max-w-2xl">
            The playable game stays completely standalone with zero sign-in walls. Connect your Google account here to read design specs or asset notes from Google Docs and Drive, or back up your C++20/CMake engine kit to Drive.
          </p>
        </div>

        {errorMessage && (
          <div className="w-full p-3 bg-[#2c121b] border border-[#fb7185] text-xs text-[#fecdd3]">
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          disabled={authBusy}
          onClick={handleSignIn}
          className="inline-flex items-center gap-3 px-4 py-2.5 bg-white hover:bg-[#f1f5f9] text-[#1f1f1f] font-medium text-sm border border-[#747775] rounded cursor-pointer disabled:opacity-60"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 48 48"
            style={{ display: 'block' }}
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
            <path fill="none" d="M0 0h48v48H0z" />
          </svg>
          <span>{authBusy ? 'Connecting...' : 'Sign in with Google'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Connected Header & Actions */}
      <div className="p-3.5 bg-[#111822] border border-[#2a3647] flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#cbd5e1]">
          Connected as <span className="font-bold text-[#38bdf8]">{user?.email ?? 'Google User'}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setPendingAction({
                kind: 'create_doc',
                title: 'Create Engine Build Plan in Google Docs?',
                description:
                  'This will create a new Google Doc titled "IRONFRAME Engine Build Plan (C++20 / SDL2)" in your Google Drive.',
              })
            }
            className="px-3 py-1.5 bg-[#182230] hover:bg-[#223044] text-[#38bdf8] font-mono-tech text-xs border border-[#334155] cursor-pointer"
          >
            Export Plan to Google Docs
          </button>
          <button
            type="button"
            onClick={() =>
              setPendingAction({
                kind: 'upload_zip',
                title: 'Upload C++20 Engine Kit ZIP to Google Drive?',
                description:
                  'This will upload "ironframe-engine-cpp20.zip" (CMake, C++20, SDL2 software rasterizer, Catch2 tests, CI/CD) to your Google Drive.',
              })
            }
            className="px-3 py-1.5 bg-[#182230] hover:bg-[#223044] text-[#f59e0b] font-mono-tech text-xs border border-[#334155] cursor-pointer"
          >
            Save C++20 ZIP to Drive
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="px-3 py-1.5 bg-[#0b1017] hover:bg-[#1a2433] text-[#94a3b8] font-mono-tech text-xs border border-[#2a3647] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Explicit Confirmation Modal for Mutating Drive/Docs Calls */}
      {pendingAction && (
        <div className="p-4 bg-[#1a1410] border-2 border-[#f59e0b] space-y-3">
          <div className="font-tactical font-bold text-sm uppercase text-[#f59e0b]">
            {pendingAction.title}
          </div>
          <p className="text-xs text-[#e2e8f0]">{pendingAction.description}</p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={executeConfirmedAction}
              className="px-4 py-1.5 bg-[#f59e0b] hover:bg-[#fbbf24] text-[#0b1017] font-tactical font-bold text-xs uppercase cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              className="px-4 py-1.5 bg-[#0b1017] hover:bg-[#1e293b] text-[#cbd5e1] font-mono-tech text-xs border border-[#334155] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {statusMessage && (
        <div className="px-3.5 py-2 bg-[#0d221c] border border-[#10b981] text-xs text-[#a7f3d0]">
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="px-3.5 py-2 bg-[#2c121b] border border-[#fb7185] text-xs text-[#fecdd3]">
          {errorMessage}
        </div>
      )}

      {/* Drive Search & File Reader */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const activeToken = token ?? getCachedAccessToken();
          if (activeToken) void fetchFiles(activeToken, searchQuery);
        }}
        className="flex gap-2"
      >
        <label htmlFor="drive-search-input" className="sr-only">
          Search Google Drive files
        </label>
        <input
          id="drive-search-input"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter Drive files or Google Docs by name..."
          className="flex-1 px-3 py-2 bg-[#090d14] border border-[#334155] text-xs text-[#e2e8f0] font-mono-tech"
        />
        <button
          type="submit"
          disabled={loadingFiles}
          className="px-4 py-2 bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#0b1017] font-tactical font-bold text-xs uppercase cursor-pointer"
        >
          {loadingFiles ? 'Loading...' : 'Refresh Drive'}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-h-[260px]">
        <div className="bg-[#0b1017] border border-[#253142] p-2 max-h-[300px] overflow-y-auto space-y-1">
          {files.length === 0 ? (
            <div className="p-4 text-xs text-[#64748b] font-mono-tech">
              {loadingFiles
                ? 'Querying Google Drive...'
                : 'No matching files loaded yet. Click "Refresh Drive" to list your files.'}
            </div>
          ) : (
            files.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleInspectFile(f)}
                className="w-full px-3 py-2 text-left bg-[#111822] hover:bg-[#192332] border border-[#253142] cursor-pointer"
              >
                <div className="font-mono-tech text-xs text-[#f8fafc] truncate">{f.name}</div>
                <div className="text-[10px] text-[#64748b] truncate">{f.mimeType}</div>
              </button>
            ))
          )}
        </div>

        <div className="bg-[#090d14] border border-[#253142] p-3 max-h-[300px] overflow-y-auto">
          {selectedContent ? (
            <div>
              <div className="font-tactical font-bold text-xs uppercase text-[#f59e0b] mb-2">
                {selectedContent.title}
              </div>
              <pre className="whitespace-pre-wrap font-mono-tech text-xs text-[#cbd5e1] leading-relaxed">
                {selectedContent.text || '(Empty document)'}
              </pre>
            </div>
          ) : (
            <div className="text-xs text-[#64748b] font-mono-tech">
              Select any Google Doc or text file on the left to inspect its contents inside the engine pipeline.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
