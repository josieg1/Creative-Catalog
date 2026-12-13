import * as React from 'react';

export type InputProps = React.ComponentProps<'input'>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', ...props }, ref) => (
    <input
      ref={ref}
      className={`cc-input ${className}`.trim()}
      {...props}
    />
  ),
);

Input.displayName = 'Input';

export { Input };
