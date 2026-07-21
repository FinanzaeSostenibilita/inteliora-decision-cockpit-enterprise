import { memo } from 'react';
import WorkspaceContent from './WorkspaceContent';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

function WorkspaceLayout({
  children,
  className = '',
  page = '',
  clean = false,
  width = 'wide',
  density = 'standard',
  fullscreen = false,
}) {
  return (
    <section
      className={cx(
        'inteliora-workspace-layout',
        page ? `workspace-page-${page}` : '',
        clean && 'is-clean',
        fullscreen && 'is-fullscreen',
        className,
      )}
      data-workspace-page={page || undefined}
    >
      <WorkspaceContent
        as="div"
        width={fullscreen ? 'fluid' : width}
        density={density}
        className="inteliora-workspace-layout-content"
      >
        {children}
      </WorkspaceContent>
    </section>
  );
}

export default memo(WorkspaceLayout);
