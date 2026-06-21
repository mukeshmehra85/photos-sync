export interface MediaItem {
  id: string;
  description?: string;
  productUrl: string;
  baseUrl: string;
  mimeType: string;
  filename: string;
  mediaMetadata: {
    creationTime: string;
    width: string;
    height: string;
    photo?: {
      cameraMake?: string;
      cameraModel?: string;
      focalLength?: number;
      apertureFNumber?: number;
      isoEquivalent?: number;
    };
    video?: {
      cameraMake?: string;
      cameraModel?: string;
      fps?: number;
      status?: string;
    };
  };
}

export interface SyncConfig {
  dateRange: 'all' | 'past_month' | 'past_week' | 'custom';
  startDate?: string;
  endDate?: string;
  mediaType: 'all' | 'photos' | 'videos';
  skipExisting: boolean;
  autoSyncInterval: number; // in minutes, 0 means disabled
}

export type SyncState = 'idle' | 'scanning' | 'syncing' | 'paused' | 'completed' | 'error';

export interface SyncStatus {
  state: SyncState;
  totalItems: number;
  scannedItems: number;
  downloadedItems: number;
  skippedItems: number;
  failedItems: number;
  totalBytes: number;
  downloadedBytes: number;
  currentFile?: string;
  currentProgress?: number; // 0 to 100 for current file
}

export interface LogMessage {
  id: string;
  timestamp: string;
  type: 'info' | 'success' | 'warn' | 'error';
  text: string;
}

export interface SavedFolder {
  name: string;
  handle: FileSystemDirectoryHandle | null;
}
