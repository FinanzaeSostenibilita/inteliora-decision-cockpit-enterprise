// ImageWidget.schema.js
export const IMAGE_WIDGET_TYPES = Object.freeze({
  STATIC: "static",
  DYNAMIC: "dynamic",
  REMOTE: "remote",
  BASE64: "base64",
  ASSET: "asset",
  DATA_BOUND: "data-bound",
  RUNTIME_BOUND: "runtime-bound",
  KPI_BOUND: "kpi-bound",
  STATUS: "status",
  ALERT: "alert",
  INSIGHT: "insight",
  FINANCIAL: "financial",
  ESG: "esg",
  RISK: "risk",
  CREDIT: "credit",
  SUPPLIER: "supplier",
  CUSTOMER: "customer",
  INDUSTRY: "industry",
  CUSTOM: "custom",
});

export const IMAGE_WIDGET_DEFAULTS = Object.freeze({
  type: IMAGE_WIDGET_TYPES.STATIC,
  variant: "standard",
  src: "",
  fallbackSrc: "",
  placeholderSrc: "",
  title: "",
  caption: "",
  alt: "",
  loading: "lazy",

  bindings: {
    src: null,
    title: null,
    caption: null,
    alt: null,
    badge: null,
    kpi: null,
    runtime: null,
  },

  visual: {
    aspectRatio: "16 / 9",
    objectFit: "cover",
    objectPosition: "center center",
    rounded: "12px",
    border: "1px solid rgba(15, 23, 42, 0.10)",
    shadow: "0 10px 30px rgba(15, 23, 42, 0.10)",
  },

  badge: {
    enabled: false,
    label: "",
    className: "",
  },

  overlay: {
    enabled: false,
    label: "",
    className: "",
  },

  icon: {
    enabled: false,
    value: "",
    className: "",
  },

  statusIndicator: {
    enabled: true,
  },

  actions: {
    copyUrl: true,
    download: false,
    downloadFilename: "inteliora-image.png",
  },

  interaction: {
    selectable: true,
    draggable: false,
  },

  states: {
    loadingLabel: "Caricamento immagine…",
    emptyLabel: "Nessuna immagine disponibile",
    errorLabel: "Immagine non disponibile",
    disabledLabel: "Immagine disabilitata",
  },

  performance: {
    decoding: "async",
    fetchPriority: "auto",
  },

  security: {
    referrerPolicy: "no-referrer",
    crossOrigin: undefined,
  },

  conditions: [],

  layoutStyle: {},
});

export function normalizeImageWidgetConfig(config = {}) {
  return {
    ...IMAGE_WIDGET_DEFAULTS,
    ...config,
    bindings: {
      ...IMAGE_WIDGET_DEFAULTS.bindings,
      ...(config.bindings || {}),
    },
    visual: {
      ...IMAGE_WIDGET_DEFAULTS.visual,
      ...(config.visual || {}),
    },
    badge: {
      ...IMAGE_WIDGET_DEFAULTS.badge,
      ...(config.badge || {}),
    },
    overlay: {
      ...IMAGE_WIDGET_DEFAULTS.overlay,
      ...(config.overlay || {}),
    },
    icon: {
      ...IMAGE_WIDGET_DEFAULTS.icon,
      ...(config.icon || {}),
    },
    statusIndicator: {
      ...IMAGE_WIDGET_DEFAULTS.statusIndicator,
      ...(config.statusIndicator || {}),
    },
    actions: {
      ...IMAGE_WIDGET_DEFAULTS.actions,
      ...(config.actions || {}),
    },
    interaction: {
      ...IMAGE_WIDGET_DEFAULTS.interaction,
      ...(config.interaction || {}),
    },
    states: {
      ...IMAGE_WIDGET_DEFAULTS.states,
      ...(config.states || {}),
    },
    performance: {
      ...IMAGE_WIDGET_DEFAULTS.performance,
      ...(config.performance || {}),
    },
    security: {
      ...IMAGE_WIDGET_DEFAULTS.security,
      ...(config.security || {}),
    },
  };
}

export function validateImageWidgetConfig(config) {
  const errors = [];

  if (!Object.values(IMAGE_WIDGET_TYPES).includes(config.type)) {
    errors.push(`Unsupported image widget type: ${config.type}`);
  }

  if (!["lazy", "eager"].includes(config.loading)) {
    errors.push(`Unsupported loading strategy: ${config.loading}`);
  }

  if (!config.actions?.downloadFilename) {
    errors.push("Download filename is required when download action is enabled.");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}