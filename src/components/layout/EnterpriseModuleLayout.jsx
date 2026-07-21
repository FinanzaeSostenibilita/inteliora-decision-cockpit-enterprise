import { memo } from "react";

import WorkspaceLayout from "./WorkspaceLayout";
import WorkspaceHeader from "./WorkspaceHeader";
import EnterpriseToolbar from "../ui/EnterpriseToolbar";

function EnterpriseModuleLayout({
  eyebrow = "Inteliora® Decision Cockpit Enterprise 2.0",
  title,
  subtitle,
  company,
  meta,
  badges,
  actions,
  toolbarSearch,
  toolbarFilters,
  toolbarLeft,
  toolbarRight,
  toolbarChildren,
  toolbarDensity = "normal",
  sidebar,
  topbar,
  breadcrumb,
  className = "",
  contentClassName = "",
  children,
}) {
  const hasToolbar =
    toolbarSearch ||
    toolbarFilters ||
    toolbarLeft ||
    toolbarRight ||
    toolbarChildren;

  return (
    <WorkspaceLayout
      sidebar={sidebar}
      topbar={topbar}
      breadcrumb={breadcrumb}
      className={`enterprise-module-layout ${className}`}
      header={
        <WorkspaceHeader
          eyebrow={eyebrow}
          title={title}
          subtitle={subtitle}
          company={company}
          meta={meta}
          badges={badges}
          actions={actions}
        />
      }
      toolbar={
        hasToolbar ? (
          <EnterpriseToolbar
            search={toolbarSearch}
            filters={toolbarFilters}
            left={toolbarLeft}
            right={toolbarRight}
            density={toolbarDensity}
          >
            {toolbarChildren}
          </EnterpriseToolbar>
        ) : null
      }
    >
      <div className={`enterprise-module-layout__content ${contentClassName}`}>
        {children}
      </div>
    </WorkspaceLayout>
  );
}

export default memo(EnterpriseModuleLayout);