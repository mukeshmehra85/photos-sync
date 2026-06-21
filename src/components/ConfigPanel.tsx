import React from 'react';
import { SyncConfig } from '../types';
import { Folder, Calendar, Image, Video, CheckSquare, Settings, AlertTriangle, Disc } from 'lucide-react';
import { motion } from 'motion/react';

interface ConfigPanelProps {
  config: SyncConfig;
  onChangeConfig: (newConfig: SyncConfig) => void;
  folderName: string | null;
  onSelectFolder: () => void;
  isFileSystemSupported: boolean;
  isSyncing: boolean;
}

export const ConfigPanel: React.FC<ConfigPanelProps> = ({
  config,
  onChangeConfig,
  folderName,
  onSelectFolder,
  isFileSystemSupported,
  isSyncing,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-xs flex flex-col gap-6">
      <div className="flex items-center gap-2 border-b border-gray-50 pb-3">
        <Settings className="w-4 h-4 text-indigo-500" />
        <h2 className="text-sm font-semibold text-gray-800 uppercase tracking-wider">
          Backup Configuration
        </h2>
      </div>

      {/* Directory Selector */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold text-gray-700 flex items-center justify-between">
          <span>Destination Folder (Local Drive)</span>
          {!isFileSystemSupported && (
            <span className="text-[10px] text-amber-500 bg-amber-50 px-2 py-0.5 rounded flex items-center gap-1 font-mono">
              <AlertTriangle className="w-3 h-3" /> Unsupported Browser
            </span>
          )}
        </label>

        {isFileSystemSupported ? (
          <div className="flex flex-col gap-2">
            <div className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all duration-300 ${
              folderName 
                ? 'border-emerald-100 bg-emerald-50/40 text-emerald-900 shadow-inner' 
                : 'border-dashed border-gray-200 bg-gray-50 hover:bg-gray-100/50 cursor-pointer text-gray-500'
            }`}
            onClick={!isSyncing ? onSelectFolder : undefined}
            >
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shadow-xs ${
                  folderName ? 'bg-emerald-500 text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  <Folder className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-xs font-semibold leading-tight">
                    {folderName ? `Folder Secured` : 'No Folder Selected'}
                  </p>
                  <p className="text-[10px] font-mono text-gray-500 truncate max-w-[200px] mt-0.5">
                    {folderName || 'Choose where files are stored'}
                  </p>
                </div>
              </div>
              
              {!isSyncing && (
                <button
                  id="btn_select_folder"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectFolder();
                  }}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors duration-200 ${
                    folderName 
                      ? 'border-emerald-300 hover:bg-emerald-100/50 text-emerald-700' 
                      : 'border-indigo-200 hover:bg-indigo-50 text-indigo-600 bg-white'
                  }`}
                >
                  {folderName ? 'Change' : 'Select Folder'}
                </button>
              )}
            </div>
            {folderName && (
              <p className="text-[10px] text-gray-500 font-sans italic">
                * Modern browsers will ask to re-grant read/write permissions upon refreshing to protect your security.
              </p>
            )}
          </div>
        ) : (
          <div className="p-4 rounded-xl border border-red-100 bg-red-50/50 text-red-900 text-xs flex flex-col gap-2">
            <p className="font-semibold flex items-center gap-1">
              <AlertTriangle className="w-4 h-4 text-red-500" /> Folder Access Unavailable
            </p>
            <p className="text-[11px] text-gray-600 leading-relaxed">
              Your current browser does not support the modern File System Access API. To download original photos & videos directly into a permanent local directory:
            </p>
            <div className="pl-2 border-l border-red-200 font-mono text-[10px] text-gray-700 flex flex-col gap-1 my-1">
              <li>Use Google Chrome or Microsoft Edge</li>
              <li>Or configure download prompt as "Ask where to save" in browser settings</li>
            </div>
            <p className="text-[11px] text-gray-500">
              * Fallback download mode is active: files will be fetched and downloaded individually directly via browser anchor tags.
            </p>
          </div>
        )}
      </div>

      <hr className="border-gray-50" />

      {/* Media Type Selector */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold text-gray-700">Backup Media Type</label>
        <div className="grid grid-cols-3 gap-2">
          {(['all', 'photos', 'videos'] as const).map((type) => (
            <button
              id={`media_type_${type}`}
              key={type}
              type="button"
              disabled={isSyncing}
              onClick={() => onChangeConfig({ ...config, mediaType: type })}
              className={`py-2 px-3 rounded-lg border flex flex-col items-center gap-1.5 transition-all text-xs font-medium cursor-pointer ${
                config.mediaType === type
                  ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 shadow-xs'
                  : 'border-gray-100 hover:border-gray-200 text-gray-600 hover:bg-gray-50'
              } ${isSyncing ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {type === 'all' && <Disc className="w-4 h-4" />}
              {type === 'photos' && <Image className="w-4 h-4" />}
              {type === 'videos' && <Video className="w-4 h-4" />}
              <span className="capitalize">{type}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Date Filter selector */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold text-gray-700">Backup Date Range</label>
        <select
          id="date_range_selector"
          disabled={isSyncing}
          value={config.dateRange}
          onChange={(e) => onChangeConfig({ ...config, dateRange: e.target.value as any })}
          className={`w-full py-2 px-3 border border-gray-200 rounded-lg text-xs font-medium focus:ring-1 focus:ring-indigo-500 focus:outline-hidden ${
            isSyncing ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          <option value="all">⚡ All Time (Download Every Photo/Video)</option>
          <option value="past_month">📅 Past Month only</option>
          <option value="past_week">📅 Past Week only</option>
          <option value="custom">🛠️ Custom date range...</option>
        </select>

        {config.dateRange === 'custom' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="grid grid-cols-2 gap-2 mt-1"
          >
            <div>
              <label className="text-[10px] font-semibold text-gray-500 tracking-tight">From date</label>
              <input
                id="start_date_input"
                type="date"
                disabled={isSyncing}
                value={config.startDate || ''}
                onChange={(e) => onChangeConfig({ ...config, startDate: e.target.value })}
                className="w-full mt-0.5 p-1.5 text-xs border border-gray-200 rounded-md focus:outline-hidden focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-gray-500 tracking-tight">To date</label>
              <input
                id="end_date_input"
                type="date"
                disabled={isSyncing}
                value={config.endDate || ''}
                onChange={(e) => onChangeConfig({ ...config, endDate: e.target.value })}
                className="w-full mt-0.5 p-1.5 text-xs border border-gray-200 rounded-md focus:outline-hidden focus:border-indigo-500"
              />
            </div>
          </motion.div>
        )}
      </div>

      <hr className="border-gray-50" />

      {/* Smart Skip & Automatic interval */}
      <div className="flex flex-col gap-3">
        <label className="text-xs font-semibold text-gray-700">Backup Efficiency Settings</label>
        
        <label className="flex items-center gap-2.5 cursor-pointer text-xs text-gray-600 select-none">
          <input
            id="checkbox_skip_existing"
            type="checkbox"
            disabled={isSyncing}
            checked={config.skipExisting}
            onChange={(e) => onChangeConfig({ ...config, skipExisting: e.target.checked })}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
          />
          <div className="flex flex-col">
            <span className="font-semibold text-gray-800">Smart Ignore Existing Files</span>
            <span className="text-[10px] text-gray-400">Skip items previously synchronized to save bandwidth</span>
          </div>
        </label>

        <div className="flex flex-col gap-1.5 mt-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-gray-600">Scan & Backup Automatically</span>
            <span className="text-[10px] font-mono text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded font-bold">
              {config.autoSyncInterval === 0 ? 'Trigger Manually Only' : `Every ${config.autoSyncInterval}m`}
            </span>
          </div>
          <input
            id="slider_auto_sync"
            type="range"
            min="0"
            max="60"
            step="5"
            disabled={isSyncing}
            value={config.autoSyncInterval}
            onChange={(e) => onChangeConfig({ ...config, autoSyncInterval: parseInt(e.target.value, 10) })}
            className="w-full h-1.5 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
          <p className="text-[9px] text-gray-400">
            Automatically rescans for new uploads. Leave at 0 to control manually via the Sync button.
          </p>
        </div>
      </div>
    </div>
  );
};
