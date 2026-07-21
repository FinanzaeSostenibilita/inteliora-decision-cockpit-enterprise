import { memo } from 'react';

function EnterpriseToolbar({
  left,
  right,
  filters,
  search,
  children,
  density = 'normal',
}) {
  return (
    <div className={`enterprise-toolbar ${density}`}>
      <div className="enterprise-toolbar-left">
        {search && (
          <div className="enterprise-toolbar-search">
            {search}
          </div>
        )}

        {filters && (
          <div className="enterprise-toolbar-filters">
            {filters}
          </div>
        )}

        {left}
      </div>

      {(right || children) && (
        <div className="enterprise-toolbar-right">
          {right}
          {children}
        </div>
      )}
    </div>
  );
}

export default memo(EnterpriseToolbar);