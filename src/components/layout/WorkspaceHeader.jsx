import { memo } from 'react';

function WorkspaceHeader({
  eyebrow = 'Inteliora® Decision Cockpit',
  title,
  subtitle,
  company,
  meta,
  actions,
  badges,
}) {
  return (
    <header className="workspace-header enterprise-workspace-header">
      <div className="workspace-header-main">
        <span className="workspace-eyebrow">
          {eyebrow}
        </span>

        <div className="workspace-title-row">
          <h1>{title}</h1>

          {company?.name && (
            <span className="workspace-company-pill">
              {company.name}
            </span>
          )}
        </div>

        {subtitle && (
          <p className="workspace-subtitle">
            {subtitle}
          </p>
        )}

        {(meta || badges) && (
          <div className="workspace-header-footer">

            {meta && (
              <div className="workspace-meta">
                {meta}
              </div>
            )}

            {badges && (
              <div className="workspace-badges">
                {badges}
              </div>
            )}

          </div>
        )}
      </div>

      {actions && (
        <div className="workspace-header-actions">
          {actions}
        </div>
      )}
    </header>
  );
}

export default memo(WorkspaceHeader);