import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from '../ui/Icon';

const fallbackUser = {
  name: 'Roberto Dell’Aquila',
  role: 'CEO',
  company: 'Inteliora®',
  initials: 'RD',
};

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('');
}

function UserMenu({
  user = fallbackUser,
  onProfile,
  onSettings,
  onLogout,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  const normalizedUser = useMemo(() => {
    const name = user?.name || fallbackUser.name;

    return {
      name,
      role: user?.role || fallbackUser.role,
      company: user?.company || fallbackUser.company,
      initials: user?.initials || getInitials(name) || fallbackUser.initials,
    };
  }, [user]);

  const closeMenu = useCallback(() => {
    setOpen(false);
  }, []);

  const toggleMenu = useCallback(() => {
    setOpen(current => !current);
  }, []);

  const handleAction = useCallback(
    callback => {
      closeMenu();
      callback?.();
    },
    [closeMenu]
  );

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = event => {
      if (!menuRef.current?.contains(event.target)) {
        closeMenu();
      }
    };

    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        closeMenu();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, closeMenu]);

  return (
    <div
      ref={menuRef}
      className={`user-menu enterprise-user-menu ${open ? 'is-open' : ''} ${className}`.trim()}
    >
      <button
        type="button"
        className="user-menu-trigger"
        onClick={toggleMenu}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Menu utente ${normalizedUser.name}`}
      >
        <span className="user-menu-avatar" aria-hidden="true">
          {normalizedUser.initials}
        </span>

        <span className="user-menu-copy">
          <b>{normalizedUser.name}</b>
          <small>{normalizedUser.role}</small>
        </span>

        <Icon name="chevron-down" size={16} />
      </button>

      {open && (
        <div className="user-menu-dropdown" role="menu">
          <div className="user-menu-identity">
            <span className="user-menu-avatar large" aria-hidden="true">
              {normalizedUser.initials}
            </span>

            <div>
              <strong>{normalizedUser.name}</strong>
              <small>
                {normalizedUser.role} · {normalizedUser.company}
              </small>
            </div>
          </div>

          <button type="button" role="menuitem" onClick={() => handleAction(onProfile)}>
            <Icon name="user" size={16} />
            <span>Profilo</span>
          </button>

          <button type="button" role="menuitem" onClick={() => handleAction(onSettings)}>
            <Icon name="settings" size={16} />
            <span>Preferenze</span>
          </button>

          <hr />

          <button type="button" role="menuitem" onClick={() => handleAction(onLogout)}>
            <Icon name="log-out" size={16} />
            <span>Esci</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default memo(UserMenu);