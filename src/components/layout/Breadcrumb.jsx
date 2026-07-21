import { memo, useMemo } from 'react';
import { moduleGroups } from '../../data/modules';

function Breadcrumb({
  page,
  company,
  badges,
}) {
  const current = useMemo(() => {
    for (const group of moduleGroups) {
      const item = group.items.find(entry => entry.page === page);

      if (item) {
        return {
          group: group.label,
          label: item.label,
          icon: item.icon,
        };
      }
    }

    return null;
  }, [page]);

  if (!current) return null;

  return (
    <nav
      className="enterprise-breadcrumb"
      aria-label="Percorso di navigazione"
    >
      <span>Inteliora®</span>

      <i>/</i>

      <span>{current.group}</span>

      <i>/</i>

      <strong aria-current="page">
        {current.icon && <em>{current.icon}</em>}
        {current.label}
      </strong>

      {company?.name && (
        <>
          <i>/</i>
          <span className="breadcrumb-company">
            {company.name}
          </span>
        </>
      )}

      {badges && (
        <span className="breadcrumb-badges">
          {badges}
        </span>
      )}
    </nav>
  );
}

export default memo(Breadcrumb);