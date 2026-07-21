// VideoWidget.styles.js
export const videoWidgetStyles = {
  container: (config, state) => ({
    width: config.style.width,
    opacity: state.disabled ? 0.55 : 1,
    pointerEvents: state.disabled ? "none" : "auto",
    borderRadius: config.style.borderRadius,
    border: state.selected ? "2px solid #2563eb" : config.style.border,
    boxShadow: config.style.shadow,
    background: "#fff",
    overflow: "hidden",
    transition: "border 160ms ease, box-shadow 160ms ease, opacity 160ms ease",
  }),

  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: "12px 14px",
    borderBottom: "1px solid rgba(15, 23, 42, 0.08)",
  },

  title: {
    display: "block",
    fontSize: 14,
    lineHeight: 1.35,
    color: "#0f172a",
  },

  badge: {
    fontSize: 11,
    fontWeight: 700,
    padding: "4px 8px",
    borderRadius: 999,
    background: "rgba(37, 99, 235, 0.1)",
    color: "#1d4ed8",
    whiteSpace: "nowrap",
  },

  status: (status) => ({
    display: "inline-flex",
    marginTop: 4,
    fontSize: 11,
    color:
      status === "alert"
        ? "#b91c1c"
        : status === "success"
          ? "#047857"
          : "#475569",
  }),

  mediaShell: (config) => ({
    position: "relative",
    width: "100%",
    minHeight: config.style.minHeight,
    aspectRatio: config.style.aspectRatio,
    background: config.style.background,
    overflow: "hidden",
  }),

  video: (config) => ({
    width: "100%",
    height: "100%",
    display: "block",
    objectFit: config.style.objectFit,
    objectPosition: config.style.objectPosition,
  }),

  caption: {
    margin: 0,
    padding: "10px 14px",
    fontSize: 12,
    color: "#475569",
    lineHeight: 1.45,
  },

  overlay: {
    position: "absolute",
    inset: 0,
    zIndex: 2,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "rgba(15, 23, 42, 0.58)",
    color: "#fff",
    fontSize: 13,
    fontWeight: 600,
  },

  customOverlay: {
    position: "absolute",
    left: 12,
    bottom: 12,
    zIndex: 3,
    padding: "6px 10px",
    borderRadius: 999,
    background: "rgba(15, 23, 42, 0.72)",
    color: "#fff",
    fontSize: 12,
    fontWeight: 600,
  },

  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: 8,
    padding: "10px 14px 14px",
  },

  stateBox: {
    minHeight: 160,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#64748b",
    fontSize: 13,
  },
};