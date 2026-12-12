import { useId } from 'react';

/**
 * Input Component (UI Atom)
 * حقل إدخال نصوص أو أرقام مع دعم الـ Label ورسائل الخطأ وخصائص ARIA
 */
export function Input({
  label,
  error,
  id,
  type = 'text',
  className = '',
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="form-label">
          {label}
        </label>
      )}
      <input
        id={inputId}
        type={type}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`form-input ${error ? '!border-danger' : ''} ${className}`.trim()}
        {...props}
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs text-danger mt-1 font-medium">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Select Component (UI Atom)
 */
export function Select({
  label,
  error,
  id,
  children,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="form-label">
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`form-select ${error ? '!border-danger' : ''} ${className}`.trim()}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-danger mt-1 font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
