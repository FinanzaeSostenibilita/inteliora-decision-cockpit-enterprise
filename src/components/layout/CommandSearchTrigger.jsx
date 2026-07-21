import { memo, useCallback, useEffect } from 'react';
import Icon from '../ui/Icon';

function CommandSearchTrigger({
  onOpen,
  label = 'Ricerca globale',
  shortcut = 'Ctrl K',
  placeholder = 'Cerca aziende, moduli, widget, report...',
  className = '',
}) {
  const handleOpen = useCallback(() => {
    onOpen?.();
  }, [onOpen]);

  const handleKeyDown = useCallback(
    event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleOpen();
      }
    },
    [handleOpen]
  );

  useEffect(() => {
    const handleShortcut = event => {
      const target = event.target;

      const editable =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (editable) return;

      const isCommandSearch =
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'k';

      if (!isCommandSearch) return;

      event.preventDefault();
      handleOpen();
    };

    window.addEventListener('keydown', handleShortcut);

    return () => {
      window.removeEventListener('keydown', handleShortcut);
    };
  }, [handleOpen]);

  return (
    <button
      type="button"
      className={`command-search-trigger global-search-trigger inteliora-global-search ${className}`.trim()}
      onClick={handleOpen}
      onKeyDown={handleKeyDown}
      aria-label={`${label}. ${placeholder}`}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      title={`${label} (${shortcut})`}
    >
      <span
        className="command-search-trigger-icon"
        aria-hidden="true"
      >
        <Icon name="search" size={17} />
      </span>

      <span className="command-search-trigger-copy">
        <b>{label}</b>
        <small>{placeholder}</small>
      </span>

      <kbd>{shortcut}</kbd>
    </button>
  );
}

export default memo(CommandSearchTrigger);