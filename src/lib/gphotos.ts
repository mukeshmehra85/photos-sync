import { MediaItem } from '../types';

/**
 * Service to interact with the Google Photos Library API.
 */
export const GPhotosService = {
  /**
   * Fetch media items from the Google Photos library.
   * Uses :search for filtering by dates or types, or simple list for standard retrieval.
   */
  async fetchMediaItems(
    accessToken: string,
    config: {
      dateRange: 'all' | 'past_month' | 'past_week' | 'custom';
      startDate?: string;
      endDate?: string;
      mediaType: 'all' | 'photos' | 'videos';
    },
    pageToken?: string,
    pageSize: number = 50
  ): Promise<{ mediaItems: MediaItem[]; nextPageToken?: string }> {
    const hasDateFilter = config.dateRange !== 'all';
    const hasTypeFilter = config.mediaType !== 'all';

    // If we have filters, we must use POST to /v1/mediaItems:search
    if (hasDateFilter || hasTypeFilter) {
      const url = 'https://photoslibrary.googleapis.com/v1/mediaItems:search';
      
      const filters: any = {};

      if (hasDateFilter) {
        let start: Date;
        let end = new Date();

        if (config.dateRange === 'past_week') {
          start = new Date();
          start.setDate(end.getDate() - 7);
        } else if (config.dateRange === 'past_month') {
          start = new Date();
          start.setMonth(end.getMonth() - 1);
        } else if (config.dateRange === 'custom' && config.startDate) {
          start = new Date(config.startDate);
          if (config.endDate) {
            end = new Date(config.endDate);
          }
        } else {
          start = new Date(0); // Epoch
        }

        filters.dateFilter = {
          ranges: [
            {
              startDate: {
                year: start.getFullYear(),
                month: start.getMonth() + 1,
                day: start.getDate(),
              },
              endDate: {
                year: end.getFullYear(),
                month: end.getMonth() + 1,
                day: end.getDate(),
              },
            },
          ],
        };
      }

      if (hasTypeFilter) {
        filters.mediaTypeFilter = {
          mediaTypes: config.mediaType === 'photos' ? ['PHOTO'] : ['VIDEO'],
        };
      }

      const body: any = {
        pageSize,
        filters,
      };

      if (pageToken) {
        body.pageToken = pageToken;
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData?.error?.message || `Failed to search Google Photos: ${response.status}`);
      }

      const data = await response.json();
      return {
        mediaItems: data.mediaItems || [],
        nextPageToken: data.nextPageToken,
      };
    } else {
      // Plain fetch via GET /v1/mediaItems (no filters)
      let url = `https://photoslibrary.googleapis.com/v1/mediaItems?pageSize=${pageSize}`;
      if (pageToken) {
        url += `&pageToken=${encodeURIComponent(pageToken)}`;
      }

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData?.error?.message || `Failed to list Google Photos: ${response.status}`);
      }

      const data = await response.json();
      return {
        mediaItems: data.mediaItems || [],
        nextPageToken: data.nextPageToken,
      };
    }
  },

  /**
   * Helper to download a specific media item's bytes and write them to a local file handle.
   */
  async downloadAndSaveMediaItem(
    mediaItem: MediaItem,
    directoryHandle: FileSystemDirectoryHandle,
    onProgress?: (progress: number) => void
  ): Promise<number> {
    // 1. Resolve correct download URL
    // For original photo: append '=d'
    // For original video: append '=dv'
    const isVideo = mediaItem.mediaMetadata?.video || mediaItem.mimeType.startsWith('video/');
    const downloadSuffix = isVideo ? '=dv' : '=d';
    const downloadUrl = `${mediaItem.baseUrl}${downloadSuffix}`;

    // 2. Fetch the bytes
    const response = await fetch(downloadUrl);
    if (!response.ok) {
      throw new Error(`Failed to fetch media bytes from Google: ${response.statusText}`);
    }

    const contentLengthHeader = response.headers.get('content-length');
    const totalBytes = contentLengthHeader ? parseInt(contentLengthHeader, 10) : 0;

    // 3. Obtain a writeable file handle on the local disk
    // Use unique filename to avoid collision if requested
    const fileHandle = await directoryHandle.getFileHandle(mediaItem.filename, { create: true });
    const writable = await fileHandle.createWritable();

    // 4. Stream reading with progress monitoring
    const reader = response.body?.getReader();
    if (!reader) {
      // Fallback to simple blob write if streaming is not supported
      const blob = await response.blob();
      await writable.write(blob);
      await writable.close();
      if (onProgress) onProgress(100);
      return blob.size;
    }

    let receivedBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        await writable.write(value);
        receivedBytes += value.length;

        if (totalBytes > 0 && onProgress) {
          const percent = Math.round((receivedBytes / totalBytes) * 100);
          onProgress(percent);
        }
      }
    } finally {
      await writable.close();
    }

    return receivedBytes;
  }
};
