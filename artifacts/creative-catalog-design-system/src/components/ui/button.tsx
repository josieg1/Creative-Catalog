import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';

const variantClass = {
  default: 'cc-button--primary',
  destructive: 'cc-button--danger',
  outline: 'cc-button--outline',
  secondary: 'cc-button--secondary',
  ghost: 'cc-button--quiet',
  link: 'cc-button--link',
} as const;

const sizeClass = {
  default: 'cc-button--md',
  sm: 'cc-button--sm',
  lg: 'cc-button--lg',
  icon: 'cc-button--icon',
} as const;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  variant?: keyof typeof variantClass;
  size?: keyof typeof sizeClass;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'default', size = 'default', asChild = false, ...props }, ref) => {
    const Component = asChild ? Slot : 'button';
    return (
      <Component
        className={`cc-button ${variantClass[variant]} ${sizeClass[size]} ${className}`.trim()}
        ref={ref}
        {...props}
      />
    );
  },
);

Button.displayName = 'Button';

export { Button };
