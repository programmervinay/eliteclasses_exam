import React, { useState, useEffect } from 'react';

interface UserAvatarProps {
  name?: string | null;
  avatarUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, { box: string; text: string; px: number }> = {
  xs: { box: 'h-7 w-7', text: 'text-[10px]', px: 28 },
  sm: { box: 'h-8 w-8', text: 'text-[11px]', px: 32 },
  md: { box: 'h-10 w-10', text: 'text-xs', px: 40 },
  lg: { box: 'h-14 w-14', text: 'text-base', px: 56 },
  xl: { box: 'h-24 w-24', text: 'text-2xl', px: 96 },
};

function getInitials(name?: string | null): string {
  if (!name || !name.trim()) return 'EC';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  avatarUrl,
  size = 'sm',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  const dims = SIZE_CLASSES[size];
  const showImage = Boolean(avatarUrl) && !imgError;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full overflow-hidden border border-[#E1BFBB]/80 dark:border-[#26364A] bg-[#E5EEFF] text-[#006399] dark:bg-[#1B2B3F] dark:text-[#94CCFF] font-bold select-none ${dims.box} ${dims.text} ${className}`}
      title={name || 'Profile'}
    >
      {showImage ? (
        <img
          src={avatarUrl!}
          alt={name || 'Profile photo'}
          width={dims.px}
          height={dims.px}
          decoding="async"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
};
