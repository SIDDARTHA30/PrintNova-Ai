import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  icon,
  className = '',
  ...props
}) => {
  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3.5 top-3 text-slate-400">
            {icon}
          </div>
        )}
        <input
          className={`w-full bg-slate-50 dark:bg-[#0B1220] border text-slate-900 dark:text-white text-xs rounded-xl py-2.5 ${
            icon ? 'pl-10 pr-4' : 'px-4'
          } ${
            error
              ? 'border-rose-500 focus:ring-rose-500'
              : 'border-slate-200 dark:border-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
          } focus:outline-none transition-all ${className}`}
          {...props}
        />
      </div>
      {error && (
        <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">{error}</p>
      )}
    </div>
  );
};
