import React from 'react';
import { Company } from '../types';
import { getCompanyBrandIdentity, getInitials } from '../utils/companyVisuals';
import { SafeImage } from './SafeImage';

interface CompanyBrandMarkProps {
  company: Pick<Company, 'id' | 'name' | 'industry' | 'location'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export const CompanyBrandMark: React.FC<CompanyBrandMarkProps> = ({
  company,
  size = 'md',
  className = '',
}) => {
  const brand = getCompanyBrandIdentity(company);
  const sizeClass =
    size === 'xs'
      ? 'w-7 h-7 text-[10px] rounded-lg'
      : size === 'sm'
        ? 'w-9 h-9 text-[11px] rounded-xl'
        : size === 'lg'
          ? 'w-14 h-14 text-base rounded-2xl'
          : 'w-11 h-11 text-xs rounded-xl';

  return (
    <div
      className={`shrink-0 inline-flex items-center justify-center font-extrabold tracking-tight text-white shadow-md border border-white/25 select-none ${sizeClass} ${className}`}
      style={{
        background: `linear-gradient(135deg, ${brand.primary} 0%, ${brand.secondary} 100%)`,
      }}
      title={company.name}
    >
      {brand.monogram}
    </div>
  );
};

interface CompanyVisualCoverProps {
  company: Pick<Company, 'id' | 'name' | 'industry' | 'location' | 'coverImage'>;
  className?: string;
  showBrandOverlay?: boolean;
  children?: React.ReactNode;
}

export const CompanyVisualCover: React.FC<CompanyVisualCoverProps> = ({
  company,
  className = '',
  showBrandOverlay = true,
  children,
}) => {
  const brand = getCompanyBrandIdentity(company);
  const imgSrc = company.coverImage || brand.coverUrl;

  return (
    <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
      <SafeImage
        src={imgSrc}
        alt={`Không gian làm việc tại ${company.name}`}
        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        style={{ objectPosition: brand.objectPosition }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `linear-gradient(135deg, ${brand.primary}44 0%, rgba(9,14,26,0.28) 45%, rgba(9,14,26,0.88) 100%)`,
        }}
      />
      {showBrandOverlay && (
        <div className="absolute bottom-2 left-2 sm:bottom-2.5 sm:left-2.5 flex items-center gap-1.5 sm:gap-2 max-w-[78%] pointer-events-none">
          <CompanyBrandMark company={company} size="xs" className="sm:w-8 sm:h-8 sm:text-[10px]" />
          <div className="min-w-0 hidden sm:block">
            <div className="text-[10px] font-bold text-white/95 truncate drop-shadow-sm">
              {brand.facilityLabel}
            </div>
          </div>
        </div>
      )}
      {children}
    </div>
  );
};

interface CompanyHrAvatarProps {
  company: Pick<Company, 'id' | 'name' | 'industry' | 'location' | 'hrContactName'>;
  size?: 'sm' | 'md';
}

export const CompanyHrAvatar: React.FC<CompanyHrAvatarProps> = ({
  company,
  size = 'md',
}) => {
  const brand = getCompanyBrandIdentity(company);
  const initials = getInitials(company.hrContactName || company.name);
  const sizeClass = size === 'sm' ? 'w-8 h-8 text-[11px]' : 'w-10 h-10 sm:w-11 sm:h-11 text-xs';

  return (
    <div
      className={`${sizeClass} rounded-full shrink-0 inline-flex items-center justify-center font-bold text-white border-2 border-white dark:border-slate-800 shadow-sm select-none`}
      style={{
        background: `linear-gradient(135deg, ${brand.primary} 0%, ${brand.secondary} 100%)`,
      }}
      title={company.hrContactName || `${company.name} Recruiting`}
    >
      {initials}
    </div>
  );
};
