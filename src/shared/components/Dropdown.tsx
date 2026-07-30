import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import styles from './Dropdown.module.css';

export interface DropdownProps {
  align?: 'left' | 'right';
  children: ReactNode;
  trigger: ReactNode;
  triggerClassName?: string;
  triggerLabel?: string;
}

export type DropdownItemProps = ButtonHTMLAttributes<HTMLButtonElement>;

export function DropdownItem({ className, ...props }: DropdownItemProps) {
  const classes = [styles.item, className].filter(Boolean).join(' ');
  return <button {...props} type="button" role="menuitem" className={classes} />;
}

export function Dropdown({
  align = 'right',
  children,
  trigger,
  triggerClassName,
  triggerLabel,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const alignClass = align === 'left' ? styles.alignLeft : styles.alignRight;

  return (
    <div ref={dropdownRef} className={styles.dropdown}>
      <button
        type="button"
        className={[styles.trigger, triggerClassName].filter(Boolean).join(' ')}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-label={triggerLabel}
      >
        {trigger}
      </button>

      {isOpen && (
        <div className={`${styles.menu} ${alignClass}`} role="menu">
          {children}
        </div>
      )}
    </div>
  );
}
