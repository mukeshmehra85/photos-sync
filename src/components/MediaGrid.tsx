import React from 'react';
import { MediaItem } from '../types';
import { Image, Video, CheckCircle, Disc, Download, Calendar, ExternalLink } from 'lucide-react';

interface MediaGridProps {
  mediaItems: MediaItem[];
  syncedIds: Set<string>;
  totalItems: number;
}

export const MediaGrid: React.FC<MediaGridProps> = ({ mediaItems, syncedIds, totalItems }) => {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-gray-50 pb-3 mb-1">
        <div className="flex items-center gap-2">
          <Image className="w-4 h-4 text-indigo-500" />
          <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">
            Google Photos Scanner Preview
          </h2>
        </div>
        <span className="text-[10px] font-bold font-mono px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
          Displaying {mediaItems.length} of {totalItems || mediaItems.length}
        </span>
      </div>

      {mediaItems.length === 0 ? (
        <div className="text-center py-16 px-4 bg-gray-50/50 rounded-xl border border-dashed border-gray-100 flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center">
            <Disc className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-700">No media scanned yet</p>
            <p className="text-[10px] text-gray-400 max-w-[250px] mx-auto mt-1 leading-relaxed">
              Authenticate and select local sync settings to begin automatic exploration.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-72 overflow-y-auto pr-1">
          {mediaItems.map((item) => {
            const isVideo = item.mediaMetadata?.video || item.mimeType.startsWith('video/');
            const isSynced = syncedIds.has(item.id);
            const creationDate = item.mediaMetadata?.creationTime 
              ? new Date(item.mediaMetadata.creationTime).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: '2-digit'
                })
              : 'Unknown date';

            return (
              <div 
                key={item.id} 
                className="group relative aspect-square border border-gray-100 bg-gray-50 rounded-lg overflow-hidden shadow-xs hover:shadow-xs transition-shadow duration-300"
              >
                {/* Media Image Thumbnail */}
                <img 
                  src={`${item.baseUrl}=w150-h150-c`} 
                  alt={item.description || item.filename}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                  referrerPolicy="no-referrer"
                  loading="lazy"
                />

                {/* Cover Backdrop Overlay */}
                <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

                {/* Media Type Icon & Date Tag */}
                <div className="absolute top-1.5 left-1.5 bg-black/50 text-white rounded-md p-1 backdrop-blur-xs flex items-center justify-center">
                  {isVideo ? <Video className="w-3.5 h-3.5" /> : <Image className="w-3.5 h-3.5" />}
                </div>

                {/* Synced Success Overlay Stamp */}
                {isSynced && (
                  <div className="absolute top-1.5 right-1.5 bg-emerald-500 text-white rounded-full p-0.5 shadow-sm">
                    <CheckCircle className="w-3.5 h-3.5" />
                  </div>
                )}

                {/* Hover Meta Elements overlay */}
                <div className="absolute bottom-2 left-2 right-2 flex flex-col pointer-events-none text-white opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <span className="text-[9px] font-mono font-bold truncate tracking-tight">
                    {item.filename}
                  </span>
                  <span className="text-[8px] font-sans text-gray-200 mt-0.5 flex items-center gap-1 font-semibold">
                    <Calendar className="w-2.5 h-2.5 shrink-0" /> {creationDate}
                  </span>
                </div>

                {/* Link out button inside Thumbnail */}
                <a 
                  href={item.productUrl} 
                  target="_blank" 
                  rel="noreferrer"
                  className="absolute bottom-1.5 right-1.5 p-1 rounded-md bg-white/15 text-white/80 hover:text-white hover:bg-white/30 backdrop-blur-xs shadow-xs hidden md:group-hover:flex"
                  title="Open original on photos.google.com"
                >
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
