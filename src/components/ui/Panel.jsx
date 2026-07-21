import { memo, useMemo } from 'react';
import IconButton from './IconButton';
import EnterpriseSurface from './EnterpriseSurface';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

const Panel = memo(function Panel({
  title,
  subtitle,
  eyebrow,
  icon,
  action,
  actions,
  toolbar,
  footer,
  children,
  className = '',
  tone = 'default',
  status = 'none',
  ai = false,
  tools = true,
  variant = 'panel',
  density = 'standard',
  elevation = 'medium',
  radius = 'lg',
  interactive = false,
  selected = false,
  loading = false,
  disabled = false,
  skeleton = false,
  skeletonRows = 3,
  collapsible = false,
  defaultCollapsed = false,
  collapsed,
  onCollapseChange,
  hideHeader = false,
  as,
  bodyAs,
  headerClassName = '',
  contentClassName = '',
  footerClassName = '',
  ...rest
}) {
  const resolvedActions = useMemo(() => {
    const hasCustomActions = Boolean(action || actions || toolbar);

    return (
      <>
        {action}
        {actions}
        {toolbar}
        {tools ? (
          <>
            <IconButton icon="export" label="Esporta pannello" size="sm" />
            <IconButton icon="settings" label="Configura pannello" size="sm" />
          </>
        ) : null}
        {!hasCustomActions && !tools ? null : null}
      </>
    );
  }, [action, actions, toolbar, tools]);

  return (
    <EnterpriseSurface
      as={as}
      bodyAs={bodyAs}
      variant={variant}
      tone={tone}
      status={status}
      ai={ai}
      density={density}
      elevation={elevation}
      radius={radius}
      interactive={interactive}
      selected={selected}
      loading={loading}
      disabled={disabled}
      skeleton={skeleton}
      skeletonRows={skeletonRows}
      collapsible={collapsible}
      defaultCollapsed={defaultCollapsed}
      collapsed={collapsed}
      onCollapseChange={onCollapseChange}
      title={title}
      subtitle={subtitle}
      eyebrow={eyebrow}
      icon={icon}
      actions={resolvedActions}
      footer={footer}
      hideHeader={hideHeader}
      className={cx('panel', 'int-panel', `int-panel-${tone}`, ai && 'int-panel-ai', className)}
      headerClassName={cx('int-panel-header', headerClassName)}
      contentClassName={cx('int-panel-content', contentClassName)}
      footerClassName={footerClassName}
      {...rest}
    >
      {children}
    </EnterpriseSurface>
  );
});

export default Panel;
