import React from 'react';
import { ClipboardList, Building2 } from 'lucide-react';

const Header: React.FC = () => {
  return (
    <header className="header-gradient shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 bg-white/20 rounded-xl backdrop-blur-sm">
            <ClipboardList size={22} className="text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <Building2 size={14} className="text-blue-200" />
              <span className="text-blue-200 text-xs font-medium tracking-widest uppercase">
                PT Haimen
              </span>
            </div>
            <h1 className="text-white font-bold text-lg sm:text-xl leading-tight">
              Sistem Absensi Manual
            </h1>
          </div>
          <div className="ml-auto hidden sm:flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-3 py-1.5 border border-white/20">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
            <span className="text-white text-xs font-medium">Live</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
