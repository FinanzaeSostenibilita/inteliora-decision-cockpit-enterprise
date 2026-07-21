export const ENTERPRISE_LAYOUT_SIZES = {
  SMALL: "small",
  MEDIUM: "medium",
  LARGE: "large",
  WIDE: "wide",
  FULL: "full",
};

export const ENTERPRISE_LAYOUT_POLICY = {
  FIXED: "fixed",
  RESIZABLE: "resizable",
  FLEXIBLE: "flexible",
};

export const createEnterpriseWidgetLayout = ({
  id,
  type,
  size = ENTERPRISE_LAYOUT_SIZES.MEDIUM,
  visible = true,
  order = 0,
  layout = {},
  permissions = [],
  toolbarActions = [],
  props = {},
}) => ({
  id,
  type,
  size,
  visible,
  order,
  permissions,
  toolbarActions,
  props,
  layout: {
    span: size,
    minWidth: 3,
    maxWidth: 12,
    policy: ENTERPRISE_LAYOUT_POLICY.FLEXIBLE,
    draggable: true,
    resizable: true,
    ...layout,
  },
});

export const sortEnterpriseWidgets = (widgets = []) => {
  if (!Array.isArray(widgets)) return [];

  return [...widgets].sort((a, b) => {
    const orderA = Number.isFinite(a.order) ? a.order : 0;
    const orderB = Number.isFinite(b.order) ? b.order : 0;
    return orderA - orderB;
  });
};