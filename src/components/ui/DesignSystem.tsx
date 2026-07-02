import React from 'react';
import { LucideIcon } from 'lucide-react';

// ==========================================
// 1. BUTTON COMPONENT
// ==========================================
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'secondary',
  size = 'md',
  fullWidth = false,
  icon: Icon,
  iconPosition = 'right',
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-sans font-semibold rounded-xl transition-all duration-200 select-none cursor-pointer focus:outline-none focus:ring-2 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100';
  
  const variantStyles = {
    primary: 'bg-gradient-to-tr from-[#ffd700] to-[#b8860b] hover:from-[#ffe033] hover:to-[#cfa015] text-[#131722] shadow-[0_4px_12px_rgba(255,215,0,0.15)] focus:ring-[#ffd700]/30',
    secondary: 'bg-[#1e222d] hover:bg-[#2a2e39] text-[#d1d4dc] hover:text-white border border-[#2a2e39] hover:border-[#363a45] focus:ring-gray-500/20',
    danger: 'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 hover:border-red-500/40 focus:ring-red-500/20',
    success: 'bg-emerald-500/10 hover:bg-emerald-500/20 text-[#00ff88] border border-emerald-500/20 hover:border-emerald-500/40 focus:ring-emerald-500/20',
    ghost: 'bg-transparent hover:bg-white/5 text-[#8e929e] hover:text-white focus:ring-gray-500/10'
  };

  const sizeStyles = {
    sm: 'h-8 px-3 text-[11px] gap-1.5',
    md: 'h-10 md:h-10 h-12 px-4 text-xs gap-2', // Mobile min height 48px, desktop 40px/h-10
    lg: 'h-12 px-6 text-sm gap-2.5'
  };

  const widthStyle = fullWidth ? 'w-full' : '';

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${widthStyle} ${className}`}
      disabled={disabled}
      {...props}
    >
      {Icon && iconPosition === 'right' && <Icon className="h-4 w-4 shrink-0" />}
      <span>{children}</span>
      {Icon && iconPosition === 'left' && <Icon className="h-4 w-4 shrink-0" />}
    </button>
  );
};

// ==========================================
// 2. CARD COMPONENT
// ==========================================
interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverEffect?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  hoverEffect = false,
  ...props
}) => {
  return (
    <div
      className={`bg-[#1e222d] border border-[#2a2e39] rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.15)] overflow-hidden transition-all duration-200 ${
        hoverEffect ? 'hover:border-[#363a45] hover:shadow-[0_6px_24px_rgba(0,0,0,0.22)]' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => {
  return (
    <div
      className={`px-6 py-4 border-b border-[#2a2e39]/50 flex items-center justify-between gap-4 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => {
  return (
    <div className={`p-6 ${className}`} {...props}>
      {children}
    </div>
  );
};

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => {
  return (
    <div
      className={`px-6 py-4 border-t border-[#2a2e39]/30 bg-[#171d2b]/10 flex items-center justify-end gap-3 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

// ==========================================
// 3. INPUT COMPONENT
// ==========================================
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: LucideIcon;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  icon: Icon,
  className = '',
  id,
  ...props
}) => {
  return (
    <div className="w-full space-y-1.5 text-right">
      {label && (
        <label htmlFor={id} className="block text-[11px] font-semibold text-gray-400 select-none">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-gray-500">
            <Icon className="h-4 w-4" />
          </div>
        )}
        <input
          id={id}
          className={`w-full h-10 ${Icon ? 'pr-10' : 'px-3'} pl-3 bg-[#131722] border rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-[#ffd700] focus:ring-2 focus:ring-[#ffd700]/10 transition-all duration-200 ${
            error ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/10' : 'border-[#2a2e39]'
          } ${className}`}
          {...props}
        />
      </div>
      {error && (
        <p className="text-[10px] text-red-400 mt-1 mr-1">{error}</p>
      )}
    </div>
  );
};

// ==========================================
// 4. BADGE COMPONENT
// ==========================================
interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'gold' | 'green' | 'red' | 'blue' | 'gray' | 'purple';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'gray',
  className = '',
  ...props
}) => {
  const variantStyles = {
    gold: 'bg-amber-500/10 text-[#ffd700] border border-amber-500/20',
    green: 'bg-[#00ff88]/10 text-[#00ff88] border border-[#00ff88]/20',
    red: 'bg-red-500/10 text-red-400 border border-red-500/20',
    blue: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
    gray: 'bg-gray-500/10 text-gray-300 border border-gray-500/20',
    purple: 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};

// ==========================================
// 5. ALERT COMPONENT
// ==========================================
interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'info' | 'success' | 'warning' | 'error';
  icon?: LucideIcon;
}

export const Alert: React.FC<AlertProps> = ({
  children,
  variant = 'info',
  icon: Icon,
  className = '',
  ...props
}) => {
  const variantStyles = {
    info: 'bg-blue-500/10 border-blue-500/30 text-blue-200',
    success: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200',
    warning: 'bg-amber-500/10 border-amber-500/30 text-amber-200',
    error: 'bg-red-500/10 border-red-500/30 text-red-200'
  };

  return (
    <div
      className={`border rounded-xl p-4 flex items-start gap-3 text-xs leading-relaxed ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {Icon && <Icon className="h-4.5 w-4.5 shrink-0 mt-0.5" />}
      <div className="flex-1">{children}</div>
    </div>
  );
};

// ==========================================
// 6. MODAL & DIALOG COMPONENTS
// ==========================================
interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md'
}) => {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl'
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Overlay backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal content */}
      <div className={`relative w-full ${sizeClasses[size]} bg-[#1e222d] border border-[#2a2e39] rounded-2xl shadow-2xl overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200`}>
        {title && (
          <div className="px-6 py-4 border-b border-[#2a2e39]/50 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">{title}</h3>
            <button
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-white rounded-lg hover:bg-white/5 transition-all cursor-pointer"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};
