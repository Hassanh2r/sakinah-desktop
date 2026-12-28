import React from 'react';
import { clsx } from 'clsx';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className, onClick }) => (
  <div
    onClick={onClick}
    className={clsx('sakinah-card p-5', onClick && 'cursor-pointer', className)}
  >
    {children}
  </div>
);

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
    <div>
      <h1 className="text-2xl font-bold text-primary tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm text-secondary mt-1">{subtitle}</p>}
    </div>
    {action && <div className="flex items-center gap-2">{action}</div>}
  </div>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost' | 'gold' | 'danger';
    size?: 'sm' | 'md' | 'lg';
  }
> = ({ variant = 'primary', size = 'md', className, children, ...props }) => {
  const variants = {
    primary: 'bg-accent hover:bg-accent-hover text-accent-fg shadow-sm',
    secondary:
      'bg-elevated hover:bg-subtle text-primary border border-border hover:border-border-strong',
    ghost: 'bg-transparent hover:bg-subtle text-secondary hover:text-primary',
    gold: 'bg-gold-soft hover:bg-gold/25 text-gold border border-gold/30',
    danger: 'bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-lg',
    md: 'px-4 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3 text-base rounded-2xl',
  };
  return (
    <button
      {...props}
      className={clsx(
        'inline-flex items-center justify-center gap-2 font-medium transition duration-150 disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
};

export const Toggle: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
}> = ({ checked, onChange, label, description }) => (
  <label className="flex items-center justify-between gap-4 cursor-pointer py-1.5">
    {(label || description) && (
      <div className="min-w-0">
        {label && <div className="text-sm font-medium text-primary">{label}</div>}
        {description && <div className="text-xs text-secondary mt-0.5">{description}</div>}
      </div>
    )}
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors duration-200 focus:outline-none',
        checked ? 'bg-accent border-accent' : 'bg-subtle border-border-strong'
      )}
    >
      <span
        className={clsx(
          'pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200',
          checked ? 'ltr:translate-x-5 rtl:-translate-x-5' : 'translate-x-0'
        )}
      />
    </button>
  </label>
);

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'emerald' | 'gold' | 'neutral' | 'amber';
  className?: string;
}> = ({ children, tone = 'emerald', className }) => {
  const tones = {
    emerald: 'bg-accent-soft text-accent border-accent/25',
    gold: 'bg-gold-soft text-gold border-gold/30',
    neutral: 'bg-subtle text-secondary border-border',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  };
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
};

