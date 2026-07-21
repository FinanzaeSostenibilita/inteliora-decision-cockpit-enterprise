import { memo } from 'react';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

function WorkspaceContent({
  as: Component = 'div',
  width = 'wide',
  density = 'standard',
  className = '',
  children,
}) {
  return (
    <Component
      className={cx(
        'inteliora-workspace-content',
        width && `is-${width}`,
        density && `density-${density}`,
        className,
      )}
    >
      {children}
    </Component>
  );
}

export default memo(WorkspaceContent);