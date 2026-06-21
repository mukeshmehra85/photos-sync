import React, { useEffect, useRef } from 'react';
import { LogMessage } from '../types';
import { Terminal, ShieldAlert, CheckCircle2, Info, TriangleAlert } from 'lucide-react';

interface LogConsoleProps {
  logs: LogMessage[];
  onClearLogs: () => void;
}

export const LogConsole: React.FC<LogConsoleProps> = ({ logs, onClearLogs }) => {
  const containerEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new logs
  useEffect(() => {
    containerEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="bg-gray-950 rounded-2xl p-5 border border-gray-800 shadow-xl flex flex-col gap-3 font-mono text-xs">
      <div className="flex items-center justify-between border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2 text-gray-300 font-semibold uppercase tracking-wider text-[11px]">
          <Terminal className="w-4 h-4 text-emerald-500 animate-pulse" />
          <span>System Operation & Sync Logs</span>
        </div>
        <button
          id="btn_clear_logs"
          onClick={onClearLogs}
          disabled={logs.length === 0}
          className="text-[10px] text-gray-500 hover:text-gray-300 font-semibold px-2 py-0.5 rounded-md hover:bg-gray-900 transition-colors"
        >
          Clear
        </button>
      </div>

      <div className="h-44 overflow-y-auto flex flex-col gap-2 scrollbar-thin scrollbar-thumb-gray-800 pr-2 leading-relaxed">
        {logs.length === 0 ? (
          <div className="text-gray-600 italic flex items-center justify-center h-full text-center">
            System is active. Download triggers will start logging here.
          </div>
        ) : (
          logs.map((log) => {
            let typeColor = 'text-gray-400';
            let icon = <Info className="w-3.5 h-3.5 shrink-0" />;

            if (log.type === 'success') {
              typeColor = 'text-emerald-400';
              icon = <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
            } else if (log.type === 'warn') {
              typeColor = 'text-amber-400';
              icon = <TriangleAlert className="w-3.5 h-3.5 shrink-0" />;
            } else if (log.type === 'error') {
              typeColor = 'text-red-400';
              icon = <ShieldAlert className="w-3.5 h-3.5 shrink-0" />;
            }

            return (
              <div key={log.id} className="flex gap-2.5 items-start py-0.5 border-b border-gray-900/40">
                <span className="text-[10px] text-gray-600 shrink-0 font-sans">{log.timestamp}</span>
                <span className={`${typeColor}`}>
                  {icon}
                </span>
                <span className="text-gray-300 break-all">{log.text}</span>
              </div>
            );
          })
        )}
        <div ref={containerEndRef} />
      </div>
    </div>
  );
};
