import React from 'react';

interface LocalEatsLogoProps {
  width?: number | string;
  height?: number | string;
  className?: string;
  showBackground?: boolean;
  iconOnly?: boolean;
}

/** Reuse the owner’s original, repository-tracked brand artwork.
 *  Wide slots show the original wordmark; the square badge retains the original artwork.
 */
export const LocalEatsLogo: React.FC<LocalEatsLogoProps> = ({
  width = 180,
  height = 48,
  className = '',
  showBackground = false,
  iconOnly = false,
}) => {
  
  return (
    <div className={`relative inline-flex items-center justify-center select-none ${showBackground ? 'px-3 py-1.5 sm:px-4 sm:py-2' : ''} ${className}`}>
      {showBackground && <div aria-hidden="true" className="absolute inset-0 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md border border-white/50 dark:border-slate-700/50 rounded-2xl" />}
      <span role="img" aria-label="LocalEats"
        className="relative z-[1] inline-flex max-w-full items-center gap-1 overflow-hidden"
        style={{ width, height }}>
        <span aria-hidden="true" className="h-full aspect-square shrink-0 overflow-hidden rounded-md">
          <img src="/logo.png" alt="" draggable={false}
            className="block h-full w-full object-cover" style={{ objectPosition: '50% 50%' }} />
        </span>
        {!iconOnly && <span aria-hidden="true" className="h-full min-w-0 flex-1 overflow-hidden rounded-sm">
          <img src="/logo.png" alt="" draggable={false}
            className="block h-full w-full object-cover" style={{ objectPosition: '50% 50%' }} />
        </span>}
      </span>
    </div>
  );
};
