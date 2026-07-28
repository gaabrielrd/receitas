import { NavLink, Outlet } from 'react-router-dom';

import { useGroups } from '@/features/groups';
import { Icon, Dropdown } from '@/shared/components';

import dropdownStyles from '@/shared/components/Dropdown.module.css';
import styles from '../App.module.css';

export function AuthenticatedLayout() {
  const { groups, selectedGroup, selectGroup } = useGroups();

  return (
    <section aria-label="Área de trabalho">
      <div className={styles.workspaceHeader}>
        <nav className={styles.workspaceNav} aria-label="Navegação da área de trabalho">
          <NavLink to="/app" end>
            Grupos
          </NavLink>
          <NavLink to="/app/receitas">Receitas</NavLink>
        </nav>
        {selectedGroup && (
          <Dropdown
            align="right"
            trigger={
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontWeight: 650,
                  fontSize: '0.9rem',
                }}
              >
                {selectedGroup.name}
                <Icon name="expand_more" size="small" />
              </span>
            }
          >
            {groups.map((group) => (
              <button
                key={group.id}
                type="button"
                className={dropdownStyles.item}
                onClick={() => selectGroup(group.id)}
              >
                {group.name}
              </button>
            ))}
          </Dropdown>
        )}
      </div>
      <Outlet />
    </section>
  );
}
