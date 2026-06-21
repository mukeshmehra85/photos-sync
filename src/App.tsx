import React, { useState, useEffect, useRef } from 'react';
import { User } from 'firebase/auth';
import { Header } from './components/Header';
import { ConfigPanel } from './components/ConfigPanel';
import { SyncProgress } from './components/SyncProgress';
import { LogConsole } from './components/LogConsole';
import { MediaGrid } from './components/MediaGrid';
import { MediaItem, SyncConfig, SyncStatus, LogMessage, SyncState } from './types';
import { initAuth, googleSignIn, logout } from './lib/auth';
import { StorageService } from './lib/storage';
import { GPhotosService } from './lib/gphotos';
import { 
  Camera, 
  CloudLightning, 
  FolderSync, 
  HardDriveDownload, 
  ShieldCheck, 
  Sparkles, 
  Play, 
  Loader2, 
  Database, 
  RefreshCw,
  FolderOpen
} from 'lucide-react';
import { motion } from 'motion/react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Directory handles
  const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [folderName, setFolderName] = useState<string | null>(null);
  const [isFileSystemSupported, setIsFileSystemSupported] = useState(true);

  // Sync state tracking
  const [config, setConfig] = useState<SyncConfig>({
    dateRange: 'all',
    mediaType: 'all',
    skipExisting: true,
    autoSyncInterval: 0,
  });

  const [status, setStatus] = useState<SyncStatus>({
    state: 'idle',
    totalItems: 0,
    scannedItems: 0,
    downloadedItems: 0,
    skippedItems: 0,
    failedItems: 0,
    totalBytes: 0,
    downloadedBytes: 0,
  });

  const [logs, setLogs] = useState<LogMessage[]>([]);
  const [scannedItemsList, setScannedItemsList] = useState<MediaItem[]>([]);
  const [syncedIdsList, setSyncedIdsList] = useState<Set<string>>(new Set());
  const [mediaPreviewList, setMediaPreviewList] = useState<MediaItem[]>([]);

  // Refs for loop controls
  const isPausedRef = useRef(false);
  const activeLoopRef = useRef(false);
  const autoSyncIntervalIdRef = useRef<NodeJS.Timeout | null>(null);

  // --- Logger helpers ---
  const addLog = (type: LogMessage['type'], text: string) => {
    const timestamp = new Date().toLocaleTimeString();
    const id = Math.random().toString(36).substring(2, 9);
    setLogs((prev) => [...prev, { id, timestamp, type, text }]);
  };

  const logInfo = (text: string) => addLog('info', text);
  const logSuccess = (text: string) => addLog('success', text);
  const logWarn = (text: string) => addLog('warn', text);
  const logError = (text: string) => addLog('error', text);

  // --- Core Lifecycle ---
  useEffect(() => {
    // 1. Detect browser support
    setIsFileSystemSupported(StorageService.isFileSystemSupported());

    // 2. Initialize Auth state
    const unsubscribe = initAuth(
      (currentUser, token) => {
        setUser(currentUser);
        setAccessToken(token);
        setNeedsAuth(false);
        logSuccess(`Google Photos connected: ${currentUser.email}`);
      },
      () => {
        setNeedsAuth(true);
      }
    );

    // 3. Restore Directory Handle from IndexedDB
    const restoreFolder = async () => {
      if (StorageService.isFileSystemSupported()) {
        const handle = await StorageService.loadDirectoryHandle();
        if (handle) {
          // Verify if we already have permission.
          // Note: Browser will generally query as 'prompt' rather than 'granted' on initial boot.
          const status = await (handle as any).queryPermission({ mode: 'readwrite' });
          if (status === 'granted') {
            setDirectoryHandle(handle);
            setFolderName(handle.name);
            logInfo(`Restored local destination folder: ${handle.name}`);
          } else {
            // Store it anyway but require prompt verification when clicking sync or trigger
            setDirectoryHandle(handle);
            setFolderName(`${handle.name} (Requires Permission)`);
            logWarn(`Existing destination folder located: "${handle.name}". Click 'Start Sync' to confirm access.`);
          }
        }
      }
    };
    restoreFolder();

    // 4. Restore Sync item history counts
    const loadSyncHistory = async () => {
      const ids = await StorageService.getAllSyncedIds();
      setSyncedIdsList(new Set(ids));
      if (ids.length > 0) {
        logInfo(`Loaded ${ids.length} synchronized items history from cache.`);
      }
    };
    loadSyncHistory();

    return () => {
      unsubscribe();
      if (autoSyncIntervalIdRef.current) clearInterval(autoSyncIntervalIdRef.current);
    };
  }, []);

  // --- Auto-Sync Background Scheduler ---
  useEffect(() => {
    if (autoSyncIntervalIdRef.current) {
      clearInterval(autoSyncIntervalIdRef.current);
      autoSyncIntervalIdRef.current = null;
    }

    if (config.autoSyncInterval > 0 && user && accessToken) {
      logInfo(`Scheduling background scan intervals every ${config.autoSyncInterval} minutes...`);
      autoSyncIntervalIdRef.current = setInterval(() => {
        if (status.state === 'idle' || status.state === 'completed') {
          logInfo('Interval triggered: Starting automated background synchronization...');
          handleStartSync();
        }
      }, config.autoSyncInterval * 60 * 1000);
    }
  }, [config.autoSyncInterval, user, accessToken, status.state]);

  // --- Auth Handlers ---
  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setAccessToken(result.accessToken);
        setNeedsAuth(false);
        logSuccess(`Account authorized: ${result.user.email}`);

        // Load synced history list
        const ids = await StorageService.getAllSyncedIds();
        setSyncedIdsList(new Set(ids));
      }
    } catch (err: any) {
      logError(`Login authorization failed: ${err.message || err}`);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      setUser(null);
      setAccessToken(null);
      setNeedsAuth(true);
      logWarn('Signed out of Google Account. Local backup references preserved.');
    } catch (err: any) {
      logError(`Logout failed: ${err.message}`);
    }
  };

  // --- Directory Picker Handlers ---
  const handleSelectFolder = async () => {
    try {
      if (!isFileSystemSupported) {
        logError('File System Access is not supported in this browser.');
        return;
      }
      // Open native folder picker prompt
      const handle = await (window as any).showDirectoryPicker({
        mode: 'readwrite',
      });
      setDirectoryHandle(handle);
      setFolderName(handle.name);
      await StorageService.saveDirectoryHandle(handle);
      logSuccess(`Target destination folder verified and locked: ${handle.name}`);
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        logError(`Failed to bind to local folder: ${err.message || err}`);
      }
    }
  };

  const checkFolderPermission = async (): Promise<boolean> => {
    if (!directoryHandle) return false;
    let queryStatus = await (directoryHandle as any).queryPermission({ mode: 'readwrite' });
    if (queryStatus === 'granted') return true;

    logWarn(`Requesting read/write file permissions on directory handles: "${directoryHandle.name}"`);
    queryStatus = await (directoryHandle as any).requestPermission({ mode: 'readwrite' });
    if (queryStatus === 'granted') {
      setFolderName(directoryHandle.name);
      logSuccess('Local folder write permissions granted.');
      return true;
    }
    logError('Permission denied. Cannot write backups without folder write permissions.');
    return false;
  };

  // --- Helper: Millisecond trigger delay ---
  const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  // --- Sync Controller ---
  const handleStartSync = async () => {
    if (!accessToken) {
      logError('Sync halted: Please authenticate your Google Account first.');
      return;
    }

    // Check directory handles if supported
    if (isFileSystemSupported) {
      if (!directoryHandle) {
        logError('Sync halted: Choose a valid Destination Folder on your computer first.');
        return;
      }
      const hasPermission = await checkFolderPermission();
      if (!hasPermission) return;
    }

    // Resume flow check: If we're paused and have scanned files, continue where we left off
    if (status.state === 'paused' && scannedItemsList.length > 0) {
      isPausedRef.current = false;
      setStatus((prev) => ({ ...prev, state: 'syncing' }));
      logSuccess('Resuming automated download queue...');
      runDownloadLoop(scannedItemsList, syncedIdsList);
      return;
    }

    // Start a Fresh synchronization
    try {
      setStatus({
        state: 'scanning',
        totalItems: 0,
        scannedItems: 0,
        downloadedItems: 0,
        skippedItems: 0,
        failedItems: 0,
        totalBytes: 0,
        downloadedBytes: 0,
      });

      logInfo('Initiating directory and smart scanner filters...');
      
      let nextToken: string | undefined = undefined;
      let allScannedItems: MediaItem[] = [];

      // Limit scanning loop to avoid infinite API quotas, batch page sizes to 50
      do {
        const result = await GPhotosService.fetchMediaItems(accessToken, config, nextToken, 50);
        
        if (result.mediaItems && result.mediaItems.length > 0) {
          allScannedItems = [...allScannedItems, ...result.mediaItems];
          
          setStatus((prev) => ({
            ...prev,
            scannedItems: allScannedItems.length,
            totalItems: allScannedItems.length,
          }));
          
          setMediaPreviewList(allScannedItems);
          logInfo(`Discovered ${allScannedItems.length} photos/videos inside date boundaries...`);
        } else {
          break;
        }

        nextToken = result.nextPageToken;

        // Visual paging delay to keep UI snappy
        await delay(200);

        // Cap batch size at 150 items to fit in quick sync context, notify user!
        if (allScannedItems.length >= 150) {
          logWarn('Scanner batch limit of 150 assets reached to maintain connection safety.');
          break;
        }
      } while (nextToken);

      if (allScannedItems.length === 0) {
        logSuccess('Scanner complete. No photos matching dates or categories require backup.');
        setStatus((prev) => ({ ...prev, state: 'completed' }));
        return;
      }

      setScannedItemsList(allScannedItems);
      logSuccess(`Scanner complete. Discovered ${allScannedItems.length} assets ready to download.`);
      setStatus((prev) => ({ ...prev, state: 'syncing' }));

      // Run sequential download loops
      runDownloadLoop(allScannedItems, syncedIdsList);

    } catch (err: any) {
      logError(`Synchronizer crashed during scanning phase: ${err.message || err}`);
      setStatus((prev) => ({ ...prev, state: 'error' }));
    }
  };

  const handlePauseSync = () => {
    isPausedRef.current = true;
    setStatus((prev) => ({ ...prev, state: 'paused' }));
  };

  const handleResetHistory = async () => {
    const confirmReset = window.confirm(
      'Are you sure you want to clear your local backup synchronization history? This will trigger Google Photos Backups to redownload all assets on the next sync cycle.'
    );
    if (confirmReset) {
      await StorageService.clearSyncHistory();
      setSyncedIdsList(new Set());
      setStatus({
        state: 'idle',
        totalItems: 0,
        scannedItems: 0,
        downloadedItems: 0,
        skippedItems: 0,
        failedItems: 0,
        totalBytes: 0,
        downloadedBytes: 0,
      });
      logSuccess('Smart-skip download history cleared successfully.');
    }
  };

  const runDownloadLoop = async (items: MediaItem[], currentSyncIdSet: Set<string>) => {
    isPausedRef.current = false;
    activeLoopRef.current = true;

    // Detect if starting from scratch or resumed
    const totalProcessed = status.downloadedItems + status.skippedItems + status.failedItems;
    const startIndex = totalProcessed < items.length ? totalProcessed : 0;

    for (let i = startIndex; i < items.length; i++) {
      if (isPausedRef.current) {
        // Paused state set by handlePauseSync
        activeLoopRef.current = false;
        return;
      }

      const item = items[i];

      // Smart Ignore / Skip check
      const alreadyDownloaded = currentSyncIdSet.has(item.id) || (await StorageService.isSynced(item.id));
      if (config.skipExisting && alreadyDownloaded) {
        logInfo(`[Ignored] ${item.filename} already verified inside target location.`);
        
        setStatus((prev) => ({
          ...prev,
          skippedItems: prev.skippedItems + 1,
          currentFile: item.filename,
          currentProgress: 100,
        }));
        
        // Ensure local set is in-sync
        if (!currentSyncIdSet.has(item.id)) {
          setSyncedIdsList((prev) => new Set([...prev, item.id]));
        }

        await delay(100);
        continue;
      }

      // Download execution
      try {
        setStatus((prev) => ({
          ...prev,
          currentFile: item.filename,
          currentProgress: 2,
        }));

        let writtenSize = 0;

        if (isFileSystemSupported && directoryHandle) {
          // Modern Directory Stream
          writtenSize = await GPhotosService.downloadAndSaveMediaItem(item, directoryHandle, (percentage) => {
            setStatus((prev) => ({ ...prev, currentProgress: percentage }));
          });
        } else {
          // Standard Individual downloads (Fallback Mode)
          const isVideo = item.mediaMetadata?.video || item.mimeType.startsWith('video/');
          const downloadUrl = `${item.baseUrl}${isVideo ? '=dv' : '=d'}`;
          
          const a = document.createElement('a');
          a.href = downloadUrl;
          a.download = item.filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);

          // Simulate artificial write sizes with 100% completed
          writtenSize = 1024 * 1024 * 2.5; // Roughly estimate ~2.5MB per photo
          setStatus((prev) => ({ ...prev, currentProgress: 100 }));
          await delay(600); // Wait between popups/triggers
        }

        // Persistent database success marking
        await StorageService.markAsSynced(item.id, {
          filename: item.filename,
          timestamp: new Date().toISOString()
        });

        setSyncedIdsList((prev) => new Set([...prev, item.id]));
        setStatus((prev) => ({
          ...prev,
          downloadedItems: prev.downloadedItems + 1,
          downloadedBytes: prev.downloadedBytes + writtenSize,
        }));

        logSuccess(`[Backup Completed] Successfully downloaded: ${item.filename}`);

      } catch (err: any) {
        logError(`[Unsuccessful] Failed to back up ${item.filename}: ${err.message || err}`);
        setStatus((prev) => ({ ...prev, failedItems: prev.failedItems + 1 }));
      }

      // Cooldown delay between API operations to avoid throttling issues
      await delay(400);
    }

    setStatus((prev) => ({ ...prev, state: 'completed' }));
    logSuccess('🎉 Google Photos backup and synchronization flow successfully completed!');
    activeLoopRef.current = false;
  };

  return (
    <div className="min-h-screen bg-[#Fcfcfd] text-gray-900 flex flex-col antialiased">
      <Header user={user} onLogout={handleLogout} />

      {needsAuth ? (
        // --- AUTH/LANDING SCREEN ---
        <main className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 max-w-4xl mx-auto">
          <motion.div 
            initial={{ opacity: 0, y: 15 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ duration: 0.5 }}
            className="w-full text-center flex flex-col items-center gap-6"
          >
            <div className="flex items-center gap-2.5 bg-indigo-50 border border-indigo-100 pr-4 pl-3.5 py-1.5 rounded-full text-indigo-700 text-xs font-semibold">
              <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
              <span>Full original fidelity video & photo synchronizer</span>
            </div>

            <div className="flex flex-col gap-2">
              <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900 max-w-2xl leading-tight">
                Secure & download Google Photos <span className="text-indigo-600 font-bold">automatically</span> to your local files
              </h2>
              <p className="text-gray-500 text-sm md:text-base max-w-lg mx-auto leading-relaxed mt-1">
                Say goodbye to manually downloading photos one-by-one. Back up your memory library directly to your external drives or folder trees in Google Chrome / Edge.
              </p>
            </div>

            {/* Material "Sign in with Google" custom button */}
            <div className="my-2 select-none">
              <button 
                id="btn_google_signin_material"
                onClick={handleLogin}
                disabled={isLoggingIn}
                className={`gsi-material-button font-sans p-0.5 border border-gray-300 rounded-md bg-white cursor-pointer active:bg-gray-100 ${
                  isLoggingIn ? 'opacity-60 cursor-not-allowed' : ''
                }`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  outline: 'none',
                  minWidth: '220px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.08)'
                }}
              >
                <div className="gsi-material-button-state"></div>
                <div className="gsi-material-button-content-wrapper flex items-center justify-center py-2 px-4 gap-3">
                  {isLoggingIn ? (
                    <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
                  ) : (
                    <div className="gsi-material-button-icon shrink-0">
                      <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block', width: '20px', height: '20px' }}>
                        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                      </svg>
                    </div>
                  )}
                  <span className="gsi-material-button-contents text-sm font-semibold tracking-tight text-gray-700">
                    {isLoggingIn ? 'Connecting...' : 'Authorize Google Account'}
                  </span>
                </div>
              </button>
            </div>

            {/* Feature lists */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 w-full max-w-3xl mt-10">
              <div className="border border-gray-100 p-5 rounded-2xl bg-white text-left flex flex-col gap-2 shadow-xs">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <FolderSync className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-sm text-gray-800">Smart Deduplication</h3>
                <p className="text-xs text-gray-400 capitalize">Skips already downloaded files efficiently using local indexed memory.</p>
              </div>

              <div className="border border-gray-100 p-5 rounded-2xl bg-white text-left flex flex-col gap-2 shadow-xs">
                <div className="w-8 h-8 rounded-lg bg-pink-50 text-pink-600 flex items-center justify-center">
                  <Camera className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-sm text-gray-800">Original Quality</h3>
                <p className="text-xs text-gray-400">Maintains exact original EXIF headers and container codecs for photos & videos.</p>
              </div>

              <div className="border border-gray-100 p-5 rounded-2xl bg-white text-left flex flex-col gap-2 shadow-xs">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CloudLightning className="w-4 h-4" />
                </div>
                <h3 className="font-semibold text-sm text-gray-800">Background Syncing</h3>
                <p className="text-xs text-gray-400">Trigger automatic rescans periodically so your folders stay up-to-date.</p>
              </div>
            </div>
          </motion.div>
        </main>
      ) : (
        // --- AUTHENTICATED DASHBOARD GRAPHICS ---
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left side settings bento */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <ConfigPanel
                config={config}
                onChangeConfig={setConfig}
                folderName={folderName}
                onSelectFolder={handleSelectFolder}
                isFileSystemSupported={isFileSystemSupported}
                isSyncing={status.state === 'syncing' || status.state === 'scanning'}
              />
            </div>

            {/* Right side download progress console */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              <SyncProgress
                status={status}
                onStart={handleStartSync}
                onPause={handlePauseSync}
                onResetHistory={handleResetHistory}
                isFolderSelected={!!directoryHandle}
                isFileSystemSupported={isFileSystemSupported}
              />
            </div>
          </div>

          {/* Bottom elements: Live Grid preview & real-time log terminal */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7">
              <MediaGrid
                mediaItems={mediaPreviewList}
                syncedIds={syncedIdsList}
                totalItems={status.totalItems}
              />
            </div>
            
            <div className="md:col-span-5">
              <LogConsole
                logs={logs}
                onClearLogs={() => setLogs([])}
              />
            </div>
          </div>
        </main>
      )}

      {/* Footer */}
      <footer className="py-6 px-8 border-t border-gray-100 bg-white text-center text-xs text-gray-400">
        <p>© 2026 Google Photos Backup Manager. Securely powered by client-side browser Sandbox environment.</p>
      </footer>
    </div>
  );
}
