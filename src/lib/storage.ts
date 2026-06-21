/**
 * IndexedDB storage helper to store Directory Handles and Sync History.
 * This ensures the folder chosen by the user and their sync state persist.
 */

const DB_NAME = 'GPhotosDownloaderDB';
const DB_VERSION = 1;
const FOLDER_STORE = 'folderHandles';
const SYNCED_STORE = 'syncedItems';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FOLDER_STORE)) {
        db.createObjectStore(FOLDER_STORE);
      }
      if (!db.objectStoreNames.contains(SYNCED_STORE)) {
        db.createObjectStore(SYNCED_STORE);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const StorageService = {
  /**
   * Check if the Filesystem Access API is supported.
   */
  isFileSystemSupported(): boolean {
    return 'showDirectoryPicker' in window;
  },

  /**
   * Save the Selected Directory Handle.
   */
  async saveDirectoryHandle(handle: FileSystemDirectoryHandle): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FOLDER_STORE, 'readwrite');
      const store = tx.objectStore(FOLDER_STORE);
      const request = store.put(handle, 'selected_folder');

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Load the Directory Handle.
   */
  async loadDirectoryHandle(): Promise<FileSystemDirectoryHandle | null> {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(FOLDER_STORE, 'readonly');
        const store = tx.objectStore(FOLDER_STORE);
        const request = store.get('selected_folder');

        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    } catch (e) {
      console.warn('Failed to load directory handle from IDB:', e);
      return null;
    }
  },

  /**
   * Clear the Directory Handle.
   */
  async clearDirectoryHandle(): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FOLDER_STORE, 'readwrite');
      const store = tx.objectStore(FOLDER_STORE);
      const request = store.delete('selected_folder');

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Mark a Media Item ID as successfully synchronized/downloaded.
   */
  async markAsSynced(id: string, metadata: { filename: string; timestamp: string }): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SYNCED_STORE, 'readwrite');
      const store = tx.objectStore(SYNCED_STORE);
      const request = store.put(metadata, id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  /**
   * Verify if a Media Item ID has been successfully synchronized.
   */
  async isSynced(id: string): Promise<boolean> {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(SYNCED_STORE, 'readonly');
        const store = tx.objectStore(SYNCED_STORE);
        const request = store.get(id);

        request.onsuccess = () => resolve(!!request.result);
        request.onerror = () => reject(request.error);
      });
    } catch (e) {
      return false;
    }
  },

  /**
   * Get all synced IDs list.
   */
  async getAllSyncedIds(): Promise<string[]> {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(SYNCED_STORE, 'readonly');
        const store = tx.objectStore(SYNCED_STORE);
        const request = store.getAllKeys();

        request.onsuccess = () => resolve((request.result as string[]) || []);
        request.onerror = () => reject(request.error);
      });
    } catch (e) {
      return [];
    }
  },

  /**
   * Reset Sync History logs.
   */
  async clearSyncHistory(): Promise<void> {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SYNCED_STORE, 'readwrite');
      const store = tx.objectStore(SYNCED_STORE);
      const request = store.clear();

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
};
