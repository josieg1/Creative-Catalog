import * as React from 'react';

export type InputProps = React.ComponentProps<'input'> & {
  /** Set by the system and not editable: dithered, not just faded. Needs controls.css. */
  unavailable?: boolean;
};

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', unavailable = false, ...props }, ref) => (
    <input
      ref={ref}
      className={`cc-input${unavailable ? ' cc-input--unavailable' : ''} ${className}`.trim()}
      aria-readonly={unavailable || undefined}
      {...props}
      disabled={unavailable || props.disabled}
    />
  ),
);

Input.displayName = 'Input';

export { Input };
