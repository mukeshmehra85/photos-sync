import React from 'react';
import { SyncStatus } from '../types';
import { Play, Pause, RefreshCw, CheckCircle, AlertTriangle, CloudDownload, Disc, Database, Check, History, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface SyncProgressProps {
  status: SyncStatus;
  onStart: () => void;
  onPause: () => void;
  onResetHistory: () => void;
  isFolderSelected: boolean;
  isFileSystemSupported: boolean;
}

export const SyncProgress: React.FC<SyncProgressProps> = ({
  status,
  onStart,
  onPause,
  onResetHistory,
  isFolderSelected,
  isFileSystemSupported,
}) => {
  const isSyncActive = status.state === 'syncing' || status.state === 'scanning';
  const showBtn = isFileSystemSupported ? isFolderSelected : true;

  // Let's format total downloaded bytes cleanly
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Compute calculated percentage
  const totalItemsCount = status.totalItems;
  const processedItemsCount = status.downloadedItems + status.skippedItems + status.failedItems;
  const globalPercentage = Math.min(
    100,
    totalItemsCount > 0 ? Math.round((processedItemsCount / totalItemsCount) * 100) : 0
  );

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-xs flex flex-col gap-6 h-full justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-gray-50 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <CloudDownload className="w-4 h-4 text-indigo-500" />
            <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">
              Backup Engine State
            </h2>
          </div>
          <span className={`text-[10px] uppercase font-bold tracking-widest font-mono px-2.5 py-0.5 rounded-full flex items-center gap-1.5 ${
            status.state === 'syncing' ? 'bg-indigo-50 text-indigo-600 animate-pulse' :
            status.state === 'scanning' ? 'bg-amber-50 text-amber-600 animate-pulse' :
            status.state === 'paused' ? 'bg-gray-100 text-gray-600' :
            status.state === 'completed' ? 'bg-emerald-50 text-emerald-600' :
            status.state === 'error' ? 'bg-red-50 text-red-600' :
            'bg-gray-50 text-gray-400'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${
              status.state === 'syncing' ? 'bg-indigo-500 animate-ping' :
              status.state === 'scanning' ? 'bg-amber-500' :
              status.state === 'paused' ? 'bg-gray-400' :
              status.state === 'completed' ? 'bg-emerald-500' :
              status.state === 'error' ? 'bg-red-500 animate-ping' :
              'bg-gray-300'
            }`} />
            {status.state}
          </span>
        </div>

        {/* Global Progress Bar */}
        {totalItemsCount > 0 && (
          <div className="flex flex-col gap-2 bg-indigo-50/20 p-4 rounded-xl border border-indigo-50/50 my-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-indigo-900 flex items-center gap-1.5 font-sans">
                <Sparkles className="w-3.5 h-3.5" /> Total Backup Progress
              </span>
              <span className="font-mono font-bold text-indigo-700">{globalPercentage}%</span>
            </div>
            
            <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
              <motion.div
                className="bg-indigo-600 h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${globalPercentage}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            
            <p className="text-[10px] text-gray-500 font-mono text-right">
              Processed {processedItemsCount} of {totalItemsCount} total items
            </p>
          </div>
        )}

        {/* Main Stats Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="border border-gray-50 bg-gray-50/30 p-3 rounded-xl flex flex-col">
            <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">Scanned Library</span>
            <span className="text-xl font-bold font-mono text-gray-800 mt-1">{status.totalItems || '-'}</span>
            <span className="text-[9px] text-gray-400 mt-0.5">items parsed</span>
          </div>

          <div className="border border-gray-50 bg-indigo-50/10 p-3 rounded-xl flex flex-col">
            <span className="text-[10px] font-semibold text-indigo-400 uppercase tracking-wider block">Downloaded Bytes</span>
            <span className="text-xl font-bold font-mono text-indigo-700 mt-1">{formatBytes(status.downloadedBytes)}</span>
            <span className="text-[9px] text-gray-400 mt-0.5">local bandwidth</span>
          </div>

          <div className="border border-gray-50 bg-emerald-50/10 p-3 rounded-xl border-emerald-50/40 flex flex-col">
            <span className="text-[10px] font-semibold text-emerald-500 uppercase tracking-wider block">Success</span>
            <span className="text-xl font-bold font-mono text-emerald-600 mt-1 flex items-center gap-1">
              {status.downloadedItems} <Check className="w-4 h-4 text-emerald-500" />
            </span>
            <span className="text-[9px] text-gray-400 mt-0.5">files created</span>
          </div>

          <div className="border border-gray-50 bg-amber-50/10 p-3 rounded-xl flex flex-col">
            <span className="text-[10px] font-semibold text-amber-500 uppercase tracking-wider block">Smart Skipped</span>
            <span className="text-xl font-bold font-mono text-amber-600 mt-1">{status.skippedItems}</span>
            <span className="text-[9px] text-gray-400 mt-0.5">redundancies saved</span>
          </div>
        </div>

        {/* Current File Progress (Syncing state only) */}
        {status.state === 'syncing' && status.currentFile && (
          <div className="border border-indigo-100 p-4 rounded-xl bg-indigo-50/30 flex flex-col gap-2 mt-2">
            <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
              <span className="truncate max-w-[200px] font-mono text-[11px] block text-indigo-900">
                📥 Backing up {status.currentFile}
              </span>
              <span className="text-indigo-600 font-mono text-xs">{status.currentProgress || 0}%</span>
            </div>
            <div className="w-full bg-indigo-100 rounded-full h-1.5 overflow-hidden">
              <div 
                className="bg-indigo-600 h-full rounded-full transition-all duration-200" 
                style={{ width: `${status.currentProgress || 0}%` }}
              />
            </div>
          </div>
        )}

        {/* Failures block if exists */}
        {status.failedItems > 0 && (
          <div className="p-3 border border-red-50 bg-red-50/30 rounded-xl flex items-center justify-between gap-3 text-red-700 text-xs mt-2">
            <span className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="w-4 h-4 text-red-500" /> 
              {status.failedItems} media item downloads failed
            </span>
            <p className="text-[10px] font-semibold underline cursor-pointer hover:text-red-900">Details</p>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 mt-6">
        {showBtn ? (
          <div className="flex gap-2">
            {isSyncActive ? (
              <button
                id="btn_pause_sync"
                type="button"
                onClick={onPause}
                className="flex-1 py-3 bg-gray-800 hover:bg-gray-900 text-white rounded-xl text-center text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors duration-200"
              >
                <Pause className="w-4 h-4" /> Pause Backup
              </button>
            ) : (
              <button
                id="btn_start_sync"
                type="button"
                onClick={onStart}
                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-center text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors duration-200"
              >
                <Play className="w-4 h-4" /> 
                {status.state === 'paused' ? 'Resume Backup' : 'Start Automatic Sync'}
              </button>
            )}
          </div>
        ) : (
          <button
            id="btn_config_folder_alert"
            disabled
            className="flex-1 py-3 bg-gray-100 text-gray-400 rounded-xl text-center text-sm font-semibold flex items-center justify-center gap-2 cursor-not-allowed"
          >
            <Database className="w-4 h-4" /> Please select a Destination Folder first
          </button>
        )}

        {/* Clear/Reset Local Sync logs */}
        <button
          id="btn_reset_history"
          onClick={onResetHistory}
          disabled={isSyncActive}
          className="py-1.5 text-[11px] text-gray-400 hover:text-gray-600 font-medium flex items-center justify-center gap-1 hover:bg-gray-50 rounded-lg max-w-max mx-auto disabled:opacity-50 disabled:pointer-events-none mt-1"
          title="Reset the smart-skip log history to redownload all photos"
        >
          <History className="w-3.5 h-3.5" /> Clear Smart-Skip Logs
        </button>
      </div>
    </div>
  );
};
