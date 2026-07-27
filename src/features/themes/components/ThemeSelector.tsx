import { Icon } from '@/shared/components';

import { getTheme, THEMES, type ThemeId } from '../model';
import { useTheme } from '../themeContext';
import styles from './ThemeSelector.module.css';

export function ThemeSelector() {
  const { error, selectTheme, status, themeId } = useTheme();
  const selectedTheme = getTheme(themeId);
  const isBusy = status === 'loading' || status === 'saving';

  const select = (nextTheme: ThemeId) => {
    void selectTheme(nextTheme);
  };

  return (
    <details className={styles.selector}>
      <summary>
        <span className={styles.summaryIcon}>
          <Icon name="palette" size="small" />
        </span>
        <span>
          <small>Tema</small>
          <strong>{selectedTheme.name}</strong>
        </span>
        <Icon className={styles.chevron} name="expand_more" size="small" />
      </summary>

      <div className={styles.panel}>
        <div className={styles.heading}>
          <div>
            <p>Aparência</p>
            <h2>Escolha seu tema</h2>
          </div>
          <span>{status === 'saving' ? 'Salvando…' : 'Sincronizado com seu perfil'}</span>
        </div>

        <fieldset disabled={isBusy} aria-describedby="theme-status">
          <legend className={styles.visuallyHidden}>Temas disponíveis</legend>
          <div className={styles.options}>
            {THEMES.map((theme) => (
              <label className={styles.option} key={theme.id}>
                <input
                  type="radio"
                  name="theme"
                  value={theme.id}
                  checked={theme.id === themeId}
                  onChange={() => select(theme.id)}
                />
                <span className={styles.preview} data-theme-preview={theme.id} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className={styles.optionCopy}>
                  <strong>{theme.name}</strong>
                  <small>{theme.mode === 'light' ? 'Claro' : 'Escuro'}</small>
                </span>
                <Icon className={styles.selectedIcon} name="check_circle" size="small" />
              </label>
            ))}
          </div>
        </fieldset>

        <p
          className={error ? styles.error : styles.status}
          id="theme-status"
          role={error ? 'alert' : 'status'}
        >
          {error ??
            (status === 'loading'
              ? 'Carregando sua preferência…'
              : 'A escolha acompanha sua conta em outros dispositivos.')}
        </p>
      </div>
    </details>
  );
}
