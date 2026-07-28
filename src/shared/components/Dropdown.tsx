import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './Dropdown.module.css';

export interface DropdownProps {
  align?: 'left' | 'right';
  children: ReactNode;
  trigger: ReactNode;
}

export function Dropdown({ align = 'right', children, trigger }: DropdownProps) {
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
        className={styles.trigger}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={isOpen}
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
