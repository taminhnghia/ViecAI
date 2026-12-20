import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, MapPin, Search, X } from 'lucide-react';

interface LocationOption {
  value: string;
  label: string;
  meta?: string;
}

interface LocationGroup {
  title: string;
  options: LocationOption[];
}

const LOCATION_GROUPS: LocationGroup[] = [
  {
    title: 'Toàn quốc & Làm việc từ xa',
    options: [
      { value: 'Tất cả địa điểm', label: 'Tất cả địa điểm', meta: '24 tỉnh/thành' },
      { value: 'Remote toàn quốc', label: 'Remote toàn quốc', meta: 'Từ xa / Online' },
    ],
  },
  {
    title: 'Thành phố trực thuộc TW',
    options: [
      { value: 'TP. Hồ Chí Minh', label: 'TP. Hồ Chí Minh', meta: 'Q.1 · Thủ Đức · SHTP' },
      { value: 'Hà Nội', label: 'Hà Nội', meta: 'Cầu Giấy · Hoàn Kiếm · Ba Đình' },
      { value: 'Đà Nẵng', label: 'Đà Nẵng', meta: 'Hải Châu · Sơn Trà · KCN Cao' },
      { value: 'Hải Phòng', label: 'Hải Phòng', meta: 'Tràng Duệ · Đình Vũ' },
      { value: 'Cần Thơ', label: 'Cần Thơ', meta: 'ĐBSCL · Trà Nóc' },
    ],
  },
  {
    title: 'KCN & Tỉnh trọng điểm Miền Bắc',
    options: [
      { value: 'Bắc Ninh', label: 'Bắc Ninh', meta: 'KCN Yên Phong · VSIP · Quế Võ' },
      { value: 'Bắc Giang', label: 'Bắc Giang', meta: 'KCN Quang Châu · Vân Trung' },
      { value: 'Vĩnh Phúc', label: 'Vĩnh Phúc', meta: 'KCN Bình Xuyên · Bá Thiện' },
      { value: 'Hải Dương', label: 'Hải Dương', meta: 'KCN Đại An · Phúc Điền' },
      { value: 'Hưng Yên', label: 'Hưng Yên', meta: 'KCN Phố Nối · Thăng Long II' },
      { value: 'Hà Nam', label: 'Hà Nam', meta: 'KCN Đồng Văn I–IV' },
      { value: 'Thái Nguyên', label: 'Thái Nguyên', meta: 'KCN Yên Bình · Điềm Thụy' },
      { value: 'Quảng Ninh', label: 'Quảng Ninh', meta: 'KCN Cái Lân · Hạ Long' },
    ],
  },
  {
    title: 'KCN & Tỉnh trọng điểm Miền Trung',
    options: [
      { value: 'Thanh Hóa', label: 'Thanh Hóa', meta: 'Khu kinh tế Nghi Sơn' },
      { value: 'Nghệ An', label: 'Nghệ An', meta: 'VSIP Nghệ An · Hoàng Mai' },
      { value: 'Quảng Nam', label: 'Quảng Nam', meta: 'Khu kinh tế mở Chu Lai' },
      { value: 'Quảng Ngãi', label: 'Quảng Ngãi', meta: 'Khu kinh tế Dung Quất' },
      { value: 'Bình Định', label: 'Bình Định', meta: 'Quy Nhơn · Nhơn Hội' },
      { value: 'Khánh Hòa', label: 'Khánh Hòa', meta: 'Nha Trang · Cam Ranh' },
    ],
  },
  {
    title: 'KCN & Tỉnh trọng điểm Miền Nam',
    options: [
      { value: 'Bình Dương', label: 'Bình Dương', meta: 'VSIP · Mỹ Phước · Sóng Thần' },
      { value: 'Đồng Nai', label: 'Đồng Nai', meta: 'Amata · Long Đức · Biên Hòa' },
      { value: 'Bà Rịa - Vũng Tàu', label: 'Bà Rịa - Vũng Tàu', meta: 'Phú Mỹ · Cái Mép' },
      { value: 'Long An', label: 'Long An', meta: 'Đức Hòa · Cần Giuộc' },
    ],
  },
];

function stripDiacritics(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

interface LocationPickerProps {
  value: string;
  onChange: (nextLocation: string) => void;
  availableLocations?: string[];
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  value,
  onChange,
  availableLocations,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 30);
    } else {
      setQuery('');
    }
  }, [open]);

  const groups = useMemo(() => {
    const known = new Set<string>();
    LOCATION_GROUPS.forEach((g) => g.options.forEach((o) => known.add(o.value)));

    const merged: LocationGroup[] = [...LOCATION_GROUPS];
    if (availableLocations?.length) {
      const extras = availableLocations
        .filter((loc) => !known.has(loc))
        .map((loc) => ({ value: loc, label: loc }));
      if (extras.length > 0) {
        merged.push({ title: 'Địa phương khác', options: extras });
      }
    }

    const q = stripDiacritics(query.trim());
    if (!q) return merged;

    return merged
      .map((g) => ({
        ...g,
        options: g.options.filter((o) =>
          stripDiacritics(`${o.label} ${o.meta || ''} ${g.title}`).includes(q)
        ),
      }))
      .filter((g) => g.options.length > 0);
  }, [availableLocations, query]);

  return (
    <div ref={wrapperRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Chọn khu vực hoặc khu công nghiệp"
        className="w-full flex items-center justify-between gap-2 pl-9 sm:pl-10 pr-2.5 py-2 sm:py-2.5 bg-transparent text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer text-left"
      >
        <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 absolute left-3 sm:left-3.5 pointer-events-none" />
        <span className="truncate">{value}</span>
        <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 right-0 sm:min-w-[320px] top-full mt-2 z-50 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
          <div className="p-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2 bg-slate-50/80 dark:bg-[#090E1A]">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tỉnh/thành, KCN (VD: VSIP, Bắc Ninh)..."
              className="flex-1 bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                aria-label="Xóa tìm kiếm địa điểm"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto p-2 space-y-2" role="listbox">
            {groups.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Không tìm thấy địa điểm hoặc KCN phù hợp
              </div>
            ) : (
              groups.map((group) => (
                <div key={group.title} className="space-y-0.5">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {group.title}
                  </div>
                  {group.options.map((opt) => {
                    const selected = value === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          onChange(opt.value);
                          setOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold'
                            : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                        }`}
                      >
                        <span className="text-xs truncate">{opt.label}</span>
                        {opt.meta && (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate max-w-[140px] shrink-0">
                            {opt.meta}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
