import React from 'react';

export default function StatusChip({ status }) {
  const getStatusStyles = () => {
    switch (status?.toLowerCase()) {
      case 'active':
      case 'pass':
      case 'approved':
      case 'transmitting':
        return {
          bg: 'bg-emerald-50',
          text: 'text-emerald-700',
          border: 'border-emerald-200',
          dot: 'bg-emerald-500 animate-pulse',
        };
      case 'calibrating':
      case 'running':
      case 'in progress':
        return {
          bg: 'bg-blue-50',
          text: 'text-blue-700',
          border: 'border-blue-200',
          dot: 'bg-blue-500 animate-ping',
        };
      case 'idle':
      case 'pending':
        return {
          bg: 'bg-slate-100',
          text: 'text-slate-600',
          border: 'border-slate-300',
          dot: 'bg-slate-400',
        };
      case 'fail':
      case 'failed':
      case 'error':
        return {
          bg: 'bg-red-50',
          text: 'text-red-700',
          border: 'border-red-200',
          dot: 'bg-red-500',
        };
      default:
        return {
          bg: 'bg-gray-50',
          text: 'text-gray-600',
          border: 'border-gray-200',
          dot: 'bg-gray-400',
        };
    }
  };

  const style = getStatusStyles();

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${style.bg} ${style.text} ${style.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      {status || 'Unknown'}
    </span>
  );
}
