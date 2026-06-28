import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import type { Karyawan } from '../types';

interface SearchableDropdownProps {
  karyawanList: Karyawan[];
  value: Karyawan | null;
  onChange: (karyawan: Karyawan | null) => void;
  placeholder?: string;
  disabled?: boolean;
}

const SearchableDropdown: React.FC<SearchableDropdownProps> = ({
  karyawanList,
  value,
  onChange,
  placeholder = 'Cari nama karyawan...',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filtered = karyawanList.filter((k) =>
    k.nama.toLowerCase().includes(query.toLowerCase())
  );

  const handleSelect = (karyawan: Karyawan) => {
    onChange(karyawan);
    setQuery('');
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(null);
    setQuery('');
    inputRef.current?.focus();
  };

  const handleToggle = () => {
    if (disabled) return;
    if (!isOpen) {
      setIsOpen(true);
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setIsOpen(false);
      setQuery('');
    }
  };

  const handleClickOutside = useCallback((e: MouseEvent) => {
    if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
      setIsOpen(false);
      setQuery('');
    }
  }, []);

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [handleClickOutside]);

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger button */}
      <div
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={handleToggle}
        className={`form-input flex items-center cursor-pointer gap-2 ${
          disabled ? 'opacity-60 cursor-not-allowed bg-slate-50' : ''
        } ${isOpen ? 'border-navy-500 ring-2 ring-navy-100' : ''}`}
      >
        {isOpen ? (
          <Search size={15} className="text-slate-400 flex-shrink-0" />
        ) : (
          <div className="flex-shrink-0 w-4 h-4" />
        )}

        {isOpen ? (
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            placeholder={placeholder}
            className="flex-1 outline-none bg-transparent text-sm text-slate-800 placeholder-slate-400"
          />
        ) : (
          <span className={`flex-1 text-sm truncate ${value ? 'text-slate-800 font-medium' : 'text-slate-400'}`}>
            {value ? value.nama : placeholder}
          </span>
        )}

        <div className="flex items-center gap-1 flex-shrink-0">
          {value && !isOpen && (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X size={13} />
            </button>
          )}
          <ChevronDown
            size={15}
            className={`text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {/* Dropdown menu */}
      {isOpen && (
        <div className="dropdown-menu max-h-60 overflow-y-auto thin-scrollbar" role="listbox">
          {filtered.length === 0 ? (
            <div className="px-3 py-6 text-center text-sm text-slate-400">
              <Search size={20} className="mx-auto mb-2 opacity-50" />
              Nama tidak ditemukan
            </div>
          ) : (
            filtered.map((k) => (
              <div
                key={k.id}
                role="option"
                aria-selected={value?.id === k.id}
                onClick={() => handleSelect(k)}
                className={`dropdown-item ${value?.id === k.id ? 'dropdown-item-selected' : ''}`}
              >
                <span className="font-medium">{k.nama}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default SearchableDropdown;
