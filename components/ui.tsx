import React from 'react';
import { AlertTriangle, CheckCircle, Clock, Info, Loader2, XCircle } from 'lucide-react';

// --- Badge ---
interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'info' | 'warning' | 'danger' | 'pending';
  appearance?: 'soft' | 'outline';
  className?: string;
  showIcon?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'info',
  appearance = 'soft',
  className = '',
  showIcon = false,
}) => {
  const softStyles = {
    success: 'bg-green-100 text-green-800',
    info: 'bg-blue-100 text-blue-800',
    warning: 'bg-yellow-100 text-yellow-800',
    danger: 'bg-red-100 text-red-800',
    pending: 'bg-gray-100 text-gray-800',
  };

  const outlineStyles = {
    success: 'border border-green-200 text-green-700 bg-transparent',
    info: 'border border-blue-200 text-blue-700 bg-transparent',
    warning: 'border border-yellow-200 text-yellow-700 bg-transparent',
    danger: 'border border-red-200 text-red-700 bg-transparent',
    pending: 'border border-gray-200 text-gray-700 bg-transparent',
  };

  const styles = appearance === 'outline' ? outlineStyles : softStyles;

  const iconMap = {
    success: CheckCircle,
    info: Info,
    warning: AlertTriangle,
    danger: XCircle,
    pending: Clock,
  };

  const Icon = iconMap[variant];

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[12px] leading-4 font-normal ${
        styles[variant]
      } ${className}`}
    >
      {showIcon && Icon && <Icon className="mr-1 h-3 w-3" />}
      {children}
    </span>
  );
};

// --- Button ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  iconOnly?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading,
  icon,
  fullWidth = false,
  iconOnly = false,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyle =
    'inline-flex items-center justify-center gap-2 border font-medium rounded shadow-sm transition-transform transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-primary active:scale-[0.98]';

  const variants = {
    primary: 'border-transparent text-white bg-brand-primary hover:opacity-95',
    secondary: 'border-neutral-border text-neutral-textStrong bg-white hover:bg-neutral-bg',
    danger: 'border-transparent text-white bg-status-danger hover:opacity-95 focus:ring-red-500',
    ghost: 'border-transparent text-neutral-text hover:bg-neutral-bg shadow-none',
  };

  const sizeStyles = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-12 px-5 text-base',
  };

  const iconOnlySizes = {
    sm: 'h-8 w-8 p-0',
    md: 'h-10 w-10 p-0',
    lg: 'h-12 w-12 p-0',
  };

  return (
    <button
      className={`${baseStyle} ${variants[variant]} ${iconOnly ? iconOnlySizes[size] : sizeStyles[size]} ${
        fullWidth ? 'w-full' : ''
      } ${disabled || isLoading ? 'opacity-60 cursor-not-allowed' : ''} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <Loader2 className="animate-spin -ml-1 mr-1 h-4 w-4" />}
      {!isLoading && icon && <span className={iconOnly ? '' : '-ml-1'}>{icon}</span>}
      {!iconOnly && children}
    </button>
  );
};

// --- Card ---
export const Card: React.FC<{ children: React.ReactNode; className?: string; title?: string; actions?: React.ReactNode }> = ({
  children,
  className = '',
  title,
  actions,
}) => (
  <div className={`bg-white shadow-card rounded border border-neutral-border overflow-hidden ${className}`}>
    {(title || actions) && (
      <div className="px-4 py-3 border-b border-neutral-border flex justify-between items-center bg-neutral-bg">
        {title && <h3 className="text-base font-bold text-neutral-textStrong">{title}</h3>}
        {actions && <div className="flex space-x-2">{actions}</div>}
      </div>
    )}
    <div className="p-4">{children}</div>
  </div>
);

// --- Input ---
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  size?: 'sm' | 'md' | 'lg';
  requiredIndicator?: boolean;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  size = 'md',
  requiredIndicator = false,
  className = '',
  required,
  ...props
}) => {
  const sizeStyles = {
    sm: 'h-8 px-2 text-xs',
    md: 'h-10 px-3 text-sm',
    lg: 'h-12 px-4 text-base',
  };

  return (
    <div className="mb-2 w-full">
      {label && (
        <label className="block text-sm font-medium text-neutral-textStrong mb-1">
          {label}
          {(requiredIndicator || required) && <span className="ml-1 text-status-danger">*</span>}
        </label>
      )}
      <input
        className={`block w-full border rounded shadow-sm placeholder:text-neutral-textMuted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary ${
          error ? 'border-status-danger' : 'border-neutral-border'
        } ${sizeStyles[size]} ${className}`}
        required={required}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-status-danger">{error}</p>}
      {!error && helperText && <p className="mt-1 text-xs text-neutral-textMuted">{helperText}</p>}
    </div>
  );
};

// --- TextArea ---
interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helperText?: string;
  size?: 'sm' | 'md' | 'lg';
  requiredIndicator?: boolean;
  error?: string;
}

export const TextArea: React.FC<TextAreaProps> = ({
  label,
  helperText,
  size = 'md',
  requiredIndicator = false,
  error,
  className = '',
  required,
  ...props
}) => {
  const sizeStyles = {
    sm: 'px-2 py-2 text-xs',
    md: 'px-3 py-2 text-sm',
    lg: 'px-4 py-3 text-base',
  };

  return (
    <div className="mb-2 w-full">
      {label && (
        <label className="block text-sm font-medium text-neutral-textStrong mb-1">
          {label}
          {(requiredIndicator || required) && <span className="ml-1 text-status-danger">*</span>}
        </label>
      )}
      <textarea
        className={`block w-full border rounded shadow-sm placeholder:text-neutral-textMuted focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary ${
          error ? 'border-status-danger' : 'border-neutral-border'
        } ${sizeStyles[size]} ${className}`}
        required={required}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-status-danger">{error}</p>}
      {!error && helperText && <p className="mt-1 text-xs text-neutral-textMuted">{helperText}</p>}
    </div>
  );
};

// --- Banner ---
interface BannerProps {
  title?: string;
  children: React.ReactNode;
  variant?: 'success' | 'info' | 'warning' | 'danger';
  onClose?: () => void;
}

export const Banner: React.FC<BannerProps> = ({ title, children, variant = 'info', onClose }) => {
  const styles = {
    success: 'bg-green-50 border-green-200 text-green-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    danger: 'bg-red-50 border-red-200 text-red-800',
  };
  const iconMap = {
    success: CheckCircle,
    info: Info,
    warning: AlertTriangle,
    danger: XCircle,
  };
  const Icon = iconMap[variant];

  return (
    <div className={`border rounded p-3 flex gap-2 items-start ${styles[variant]}`}>
      {Icon && <Icon className="h-4 w-4 mt-0.5" />}
      <div className="flex-1 text-sm">
        {title && <div className="font-semibold mb-1">{title}</div>}
        <div>{children}</div>
      </div>
      {onClose && (
        <button onClick={onClose} className="text-xs underline">
          닫기
        </button>
      )}
    </div>
  );
};

// --- Modal ---
interface ModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = '확인',
  cancelLabel = '취소',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onCancel}></div>
      <div className="relative bg-white w-[92%] max-w-[520px] rounded-md shadow-modal border border-neutral-border p-6">
        <h3 className="text-lg font-semibold text-neutral-textStrong">{title}</h3>
        {description && <p className="text-sm text-neutral-textMuted mt-2">{description}</p>}
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant="primary" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

// --- Toast ---
interface ToastProps {
  message: string;
  variant?: 'success' | 'info' | 'warning' | 'danger';
  onClose?: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, variant = 'info', onClose }) => {
  const styles = {
    success: 'bg-green-600',
    info: 'bg-blue-600',
    warning: 'bg-yellow-500 text-black',
    danger: 'bg-red-600',
  };
  const iconMap = {
    success: CheckCircle,
    info: Info,
    warning: AlertTriangle,
    danger: XCircle,
  };
  const Icon = iconMap[variant];

  return (
    <div
      className={`fixed top-4 right-4 z-50 text-white px-4 py-3 rounded-md shadow-lg flex items-center gap-2 ${
        styles[variant]
      }`}
    >
      {Icon && <Icon className="h-4 w-4" />}
      <span className="text-sm">{message}</span>
      {onClose && (
        <button className="text-xs underline ml-2" onClick={onClose}>
          닫기
        </button>
      )}
    </div>
  );
};

// --- Section Header ---
interface SectionHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  description,
  actions,
  className = '',
}) => (
  <div className={`flex flex-col gap-3 md:flex-row md:items-center md:justify-between ${className}`}>
    <div>
      <h1 className="text-2xl font-bold text-neutral-textStrong">{title}</h1>
      {description && <p className="text-neutral-textMuted">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

// --- Empty State ---
interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  size = 'md',
  className = '',
}) => {
  const sizeStyles = {
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div
      className={`w-full border border-dashed border-neutral-border rounded-lg bg-white text-center ${sizeStyles[size]} ${className}`}
    >
      {icon && (
        <div className="mx-auto mb-3 h-12 w-12 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-semibold text-neutral-textStrong">{title}</h3>
      {description && <p className="text-xs text-neutral-textMuted mt-1">{description}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
};

// --- Tabs ---
export interface TabItem {
  value: string;
  label: string;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  disabled?: boolean;
}

interface TabsProps {
  tabs: TabItem[];
  value: string;
  onChange: (value: string) => void;
  variant?: 'underline' | 'pill';
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  value,
  onChange,
  variant = 'underline',
  className = '',
}) => {
  const containerStyles =
    variant === 'pill'
      ? 'flex flex-wrap gap-2'
      : 'flex items-center gap-4 border-b border-neutral-border';

  const baseButton =
    'inline-flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors focus:outline-none';

  const variantStyles = {
    underline: {
      active: 'text-brand-primary border-b-2 border-brand-primary -mb-px',
      inactive: 'text-neutral-textMuted border-b-2 border-transparent hover:text-neutral-text',
    },
    pill: {
      active: 'bg-brand-primary text-white',
      inactive: 'bg-neutral-bg text-neutral-text hover:bg-neutral-border/60',
    },
  };

  return (
    <div className={`${containerStyles} ${className}`}>
      {tabs.map((tab) => {
        const isActive = tab.value === value;
        const styles = variantStyles[variant];
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => !tab.disabled && onChange(tab.value)}
            disabled={tab.disabled}
            className={`${baseButton} ${
              isActive ? styles.active : styles.inactive
            } ${tab.disabled ? 'opacity-50 cursor-not-allowed' : ''} ${variant === 'pill' ? 'rounded-full' : ''}`}
          >
            {tab.icon && <span className="h-4 w-4">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge && <span className="ml-1">{tab.badge}</span>}
          </button>
        );
      })}
    </div>
  );
};

// --- Table ---
interface TableProps {
  children: React.ReactNode;
  className?: string;
  wrapperClassName?: string;
}

export const Table: React.FC<TableProps> = ({ children, className = '', wrapperClassName = '' }) => (
  <div className={`overflow-x-auto ${wrapperClassName}`}>
    <table className={`min-w-full divide-y divide-neutral-border ${className}`}>{children}</table>
  </div>
);

export const TableHead: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <thead className={`bg-neutral-bg ${className}`}>{children}</thead>;

export const TableBody: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <tbody className={`bg-white divide-y divide-neutral-border ${className}`}>{children}</tbody>;

export const TableRow: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <tr className={`text-sm ${className}`} {...props}>
    {children}
  </tr>
);

export const TableHeaderCell: React.FC<{
  children: React.ReactNode;
  className?: string;
  align?: 'left' | 'center' | 'right';
}> = ({ children, className = '', align = 'left' }) => (
  <th
    className={`px-4 py-3 text-xs font-medium text-neutral-textMuted uppercase tracking-wider ${
      align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'
    } ${className}`}
  >
    {children}
  </th>
);

export const TableCell: React.FC<
  React.TdHTMLAttributes<HTMLTableCellElement> & {
    align?: 'left' | 'center' | 'right';
  }
> = ({ children, className = '', align = 'left', ...props }) => (
  <td
    className={`px-4 py-3 text-sm text-neutral-text ${
      align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'
    } ${className}`}
    {...props}
  >
    {children}
  </td>
);

// --- Skeleton ---
export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`animate-pulse rounded bg-neutral-border/70 ${className}`} />
);
