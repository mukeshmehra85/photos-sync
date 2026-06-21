import React from 'react';
import { User } from 'firebase/auth';
import { Camera, LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { motion } from 'motion/react';

interface HeaderProps {
  user: User | null;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ user, onLogout }) => {
  return (
    <header className="w-full bg-white border-b border-gray-100 py-4 px-6 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shadow-inner">
          <Camera className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight flex items-center gap-1.5">
            Google Photos Backups
            <span className="text-[10px] font-mono bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold">
              Live Sync
            </span>
          </h1>
          <p className="text-xs text-gray-500 font-sans">
            Automatic high-fidelity backup directly to your local drive
          </p>
        </div>
      </div>

      {user && (
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-4 bg-gray-50 p-1.5 pr-4 rounded-full border border-gray-100"
        >
          {user.photoURL ? (
            <img 
              referrerPolicy="no-referrer"
              src={user.photoURL} 
              alt={user.displayName || 'User profile'} 
              className="w-8 h-8 rounded-full border border-white shadow-sm"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-sm font-semibold">
              {user.displayName?.charAt(0) || user.email?.charAt(0) || '?'}
            </div>
          )}
          
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-gray-800 leading-tight flex items-center gap-1">
              {user.displayName || 'Authorized Account'}
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            </span>
            <span className="text-[10px] text-gray-500 font-mono tracking-tight">
              {user.email}
            </span>
          </div>

          <button 
            id="btn_signout"
            onClick={onLogout}
            className="p-1.5 rounded-full text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors duration-200"
            title="Sign out of account"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </motion.div>
      )}
    </header>
  );
};
