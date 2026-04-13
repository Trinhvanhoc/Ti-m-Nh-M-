import React from 'react';
import { cn, STATUS_COLORS } from '../lib/utils';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const colorClass = STATUS_COLORS[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  
  return (
    <span className={cn(
      "px-2.5 py-0.5 rounded-full text-xs font-medium border transition-colors",
      colorClass,
      className
    )}>
      {status}
    </span>
  );
};
