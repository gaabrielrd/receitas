import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
import styles from './Button.module.css';

type ButtonVariant = 'primary' | 'secondary';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: IconName;
  iconPosition?: 'left' | 'right';
  children?: ReactNode;
}

/**
 * Botão reutilizável e neutro de domínio.
 * Faz parte de `shared` e não deve conter nenhuma regra de negócio.
 */
export function Button({
  variant = 'primary',
  icon,
  iconPosition = 'left',
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      {icon && iconPosition === 'left' ? <Icon name={icon} size="small" /> : null}
      {children ? <span>{children}</span> : null}
      {icon && iconPosition === 'right' ? <Icon name={icon} size="small" /> : null}
    </button>
  );
}
