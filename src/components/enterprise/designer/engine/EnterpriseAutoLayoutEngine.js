/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Sprint J.6 — Enterprise Visual Designer Engine
 *
 * EnterpriseAutoLayoutEngine
 *
 * Enterprise-grade, reusable and independent auto-layout engine.
 */

export default class EnterpriseAutoLayoutEngine {
  constructor(config = {}) {
    this.config = {
      defaultGap: 16,
      defaultPadding: 24,
      defaultWidgetWidth: 280,
      defaultWidgetHeight: 180,
      minWidgetWidth: 160,
      minWidgetHeight: 120,
      gridColumns: 12,
      gridRowHeight: 24,
      responsiveBreakpoints: {
        desktop: 1200,
        tablet: 768,
        mobile: 480
      },
      ...config
    };

    this.executors = new Map();
    this.registerDefaultExecutors();
  }

  registerDefaultExecutors() {
    this.executors.set("vertical", this.executeVerticalLayout.bind(this));
    this.executors.set("horizontal", this.executeHorizontalLayout.bind(this));
    this.executors.set("flow", this.executeFlowLayout.bind(this));
    this.executors.set("grid", this.executeGridLayout.bind(this));
    this.executors.set("masonry", this.executeMasonryLayout.bind(this));
    this.executors.set("smart-pack", this.executeSmartPackingLayout.bind(this));
    this.executors.set("responsive", this.executeResponsiveReflow.bind(this));
    this.executors.set("template", this.executeDashboardTemplate.bind(this));
  }

  execute(layoutType, widgets = [], container = {}, options = {}) {
    const executor = this.executors.get(layoutType);

    if (!executor) {
      return {
        widgets,
        container,
        success: false,
        reason: `Unknown layout type: ${layoutType}`
      };
    }

    const result = executor(widgets, container, options);

    return {
      ...result,
      container: this.autoResizeContainer(
        result.widgets || widgets,
        result.container || container,
        options
      )
    };
  }

  executeVerticalLayout(widgets = [], container = {}, options = {}) {
    const sorted = this.sortWidgetsByPosition(widgets);
    const origin = this.getContainerOrigin(container);
    const padding = this.getContainerPadding(container, options);
    const gap = options.gap ?? this.config.defaultGap;

    let cursorY = origin.y + padding.top;

    const positioned = sorted.map((widget) => {
      const height = this.getWidgetHeight(widget);
      const width = this.getWidgetWidth(widget);

      const next = {
        ...widget,
        x: origin.x + padding.left,
        y: cursorY,
        width,
        height
      };

      cursorY += height + gap;
      return next;
    });

    return {
      widgets: positioned,
      container,
      success: true,
      layoutType: "vertical"
    };
  }

  executeHorizontalLayout(widgets = [], container = {}, options = {}) {
    const sorted = this.sortWidgetsByPosition(widgets);
    const origin = this.getContainerOrigin(container);
    const padding = this.getContainerPadding(container, options);
    const gap = options.gap ?? this.config.defaultGap;

    let cursorX = origin.x + padding.left;

    const positioned = sorted.map((widget) => {
      const height = this.getWidgetHeight(widget);
      const width = this.getWidgetWidth(widget);

      const next = {
        ...widget,
        x: cursorX,
        y: origin.y + padding.top,
        width,
        height
      };

      cursorX += width + gap;
      return next;
    });

    return {
      widgets: positioned,
      container,
      success: true,
      layoutType: "horizontal"
    };
  }

  executeFlowLayout(widgets = [], container = {}, options = {}) {
    const sorted = this.sortWidgetsByPosition(widgets);
    const origin = this.getContainerOrigin(container);
    const padding = this.getContainerPadding(container, options);
    const gap = options.gap ?? this.config.defaultGap;
    const maxWidth = this.getContainerInnerWidth(container, options);

    let cursorX = origin.x + padding.left;
    let cursorY = origin.y + padding.top;
    let rowHeight = 0;

    const positioned = sorted.map((widget) => {
      const width = this.getWidgetWidth(widget);
      const height = this.getWidgetHeight(widget);

      if (cursorX + width > origin.x + padding.left + maxWidth) {
        cursorX = origin.x + padding.left;
        cursorY += rowHeight + gap;
        rowHeight = 0;
      }

      const next = {
        ...widget,
        x: cursorX,
        y: cursorY,
        width,
        height
      };

      cursorX += width + gap;
      rowHeight = Math.max(rowHeight, height);

      return next;
    });

    return {
      widgets: positioned,
      container,
      success: true,
      layoutType: "flow"
    };
  }

  executeGridLayout(widgets = [], container = {}, options = {}) {
    const sorted = this.sortWidgetsByPosition(widgets);
    const origin = this.getContainerOrigin(container);
    const padding = this.getContainerPadding(container, options);

    const columns = options.columns ?? this.config.gridColumns;
    const gap = options.gap ?? this.config.defaultGap;
    const innerWidth = this.getContainerInnerWidth(container, options);
    const cellWidth = (innerWidth - gap * (columns - 1)) / columns;
    const rowHeight = options.rowHeight ?? this.config.gridRowHeight;

    const positioned = sorted.map((widget, index) => {
      const colSpan = Math.min(widget.colSpan ?? 3, columns);
      const rowSpan = widget.rowSpan ?? 6;

      const col = index % columns;
      const row = Math.floor(index / columns);

      return {
        ...widget,
        x: origin.x + padding.left + col * (cellWidth + gap),
        y: origin.y + padding.top + row * (rowHeight + gap),
        width: cellWidth * colSpan + gap * (colSpan - 1),
        height: rowHeight * rowSpan + gap * (rowSpan - 1)
      };
    });

    return {
      widgets: positioned,
      container,
      success: true,
      layoutType: "grid"
    };
  }

  applyEqualSpacing(widgets = [], axis = "horizontal", spacing = this.config.defaultGap) {
    if (!Array.isArray(widgets) || widgets.length <= 1) return widgets;

    const sorted = [...widgets].sort((a, b) =>
      axis === "vertical" ? a.y - b.y : a.x - b.x
    );

    let cursor = axis === "vertical" ? sorted[0].y : sorted[0].x;

    return sorted.map((widget, index) => {
      if (index === 0) return widget;

      const previous = sorted[index - 1];

      cursor =
        axis === "vertical"
          ? previous.y + this.getWidgetHeight(previous) + spacing
          : previous.x + this.getWidgetWidth(previous) + spacing;

      return {
        ...widget,
        [axis === "vertical" ? "y" : "x"]: cursor
      };
    });
  }

  distributeWidgets(widgets = [], container = {}, axis = "horizontal", options = {}) {
    if (!Array.isArray(widgets) || widgets.length <= 1) return widgets;

    const origin = this.getContainerOrigin(container);
    const padding = this.getContainerPadding(container, options);

    const sorted = [...widgets].sort((a, b) =>
      axis === "vertical" ? a.y - b.y : a.x - b.x
    );

    const available =
      axis === "vertical"
        ? this.getContainerInnerHeight(container, options)
        : this.getContainerInnerWidth(container, options);

    const totalSize = sorted.reduce(
      (sum, widget) =>
        sum + (axis === "vertical" ? this.getWidgetHeight(widget) : this.getWidgetWidth(widget)),
      0
    );

    const spacing = Math.max(0, (available - totalSize) / (sorted.length - 1));

    let cursor =
      axis === "vertical"
        ? origin.y + padding.top
        : origin.x + padding.left;

    return sorted.map((widget) => {
      const positioned = {
        ...widget,
        [axis === "vertical" ? "y" : "x"]: cursor
      };

      cursor +=
        axis === "vertical"
          ? this.getWidgetHeight(widget) + spacing
          : this.getWidgetWidth(widget) + spacing;

      return positioned;
    });
  }

  executeMasonryLayout(widgets = [], container = {}, options = {}) {
    const sorted = this.sortWidgetsByPosition(widgets);
    const origin = this.getContainerOrigin(container);
    const padding = this.getContainerPadding(container, options);
    const gap = options.gap ?? this.config.defaultGap;
    const columns = options.columns ?? 3;
    const innerWidth = this.getContainerInnerWidth(container, options);
    const columnWidth = (innerWidth - gap * (columns - 1)) / columns;

    const columnHeights = new Array(columns).fill(origin.y + padding.top);

    const positioned = sorted.map((widget) => {
      const columnIndex = columnHeights.indexOf(Math.min(...columnHeights));
      const height = this.getWidgetHeight(widget);

      const next = {
        ...widget,
        x: origin.x + padding.left + columnIndex * (columnWidth + gap),
        y: columnHeights[columnIndex],
        width: columnWidth,
        height
      };

      columnHeights[columnIndex] += height + gap;
      return next;
    });

    return {
      widgets: positioned,
      container,
      success: true,
      layoutType: "masonry"
    };
  }

  executeSmartPackingLayout(widgets = [], container = {}, options = {}) {
    const sorted = [...widgets].sort((a, b) => {
      const areaA = this.getWidgetWidth(a) * this.getWidgetHeight(a);
      const areaB = this.getWidgetWidth(b) * this.getWidgetHeight(b);
      return areaB - areaA;
    });

    const origin = this.getContainerOrigin(container);
    const padding = this.getContainerPadding(container, options);
    const gap = options.gap ?? this.config.defaultGap;
    const maxWidth = this.getContainerInnerWidth(container, options);

    const placed = [];
    let cursorX = origin.x + padding.left;
    let cursorY = origin.y + padding.top;
    let rowHeight = 0;

    sorted.forEach((widget) => {
      const width = this.getWidgetWidth(widget);
      const height = this.getWidgetHeight(widget);

      if (cursorX + width > origin.x + padding.left + maxWidth) {
        cursorX = origin.x + padding.left;
        cursorY += rowHeight + gap;
        rowHeight = 0;
      }

      placed.push({
        ...widget,
        x: cursorX,
        y: cursorY,
        width,
        height
      });

      cursorX += width + gap;
      rowHeight = Math.max(rowHeight, height);
    });

    return {
      widgets: placed,
      container,
      success: true,
      layoutType: "smart-pack"
    };
  }

  executeResponsiveReflow(widgets = [], container = {}, options = {}) {
    const width = this.getContainerWidth(container);

    let layoutType = "grid";
    let columns = 4;

    if (width <= this.config.responsiveBreakpoints.mobile) {
      layoutType = "vertical";
      columns = 1;
    } else if (width <= this.config.responsiveBreakpoints.tablet) {
      layoutType = "flow";
      columns = 2;
    } else if (width <= this.config.responsiveBreakpoints.desktop) {
      layoutType = "grid";
      columns = 3;
    }

    return this.execute(layoutType, widgets, container, {
      ...options,
      columns
    });
  }

  executeDashboardTemplate(widgets = [], container = {}, options = {}) {
    const template = options.template ?? "executive";

    const templates = {
      executive: [
        { colSpan: 3, rowSpan: 5 },
        { colSpan: 3, rowSpan: 5 },
        { colSpan: 3, rowSpan: 5 },
        { colSpan: 3, rowSpan: 5 },
        { colSpan: 8, rowSpan: 12 },
        { colSpan: 4, rowSpan: 12 }
      ],
      risk: [
        { colSpan: 4, rowSpan: 6 },
        { colSpan: 4, rowSpan: 6 },
        { colSpan: 4, rowSpan: 6 },
        { colSpan: 6, rowSpan: 12 },
        { colSpan: 6, rowSpan: 12 }
      ],
      operational: [
        { colSpan: 3, rowSpan: 5 },
        { colSpan: 3, rowSpan: 5 },
        { colSpan: 6, rowSpan: 5 },
        { colSpan: 12, rowSpan: 12 }
      ]
    };

    const layout = templates[template] ?? templates.executive;

    const templatedWidgets = widgets.map((widget, index) => ({
      ...widget,
      ...(layout[index] ?? { colSpan: 4, rowSpan: 8 })
    }));

    return this.executeGridLayout(templatedWidgets, container, options);
  }

  autoResizeContainer(widgets = [], container = {}, options = {}) {
    if (!options.autoResizeContainer && !container.autoResize) return container;

    const padding = this.getContainerPadding(container, options);

    const maxRight = widgets.reduce(
      (max, widget) => Math.max(max, widget.x + this.getWidgetWidth(widget)),
      0
    );

    const maxBottom = widgets.reduce(
      (max, widget) => Math.max(max, widget.y + this.getWidgetHeight(widget)),
      0
    );

    return {
      ...container,
      width: Math.max(this.getContainerWidth(container), maxRight + padding.right),
      height: Math.max(this.getContainerHeight(container), maxBottom + padding.bottom)
    };
  }

  sortWidgetsByPosition(widgets = []) {
    return [...widgets].sort((a, b) => {
      if ((a.y ?? 0) === (b.y ?? 0)) {
        return (a.x ?? 0) - (b.x ?? 0);
      }

      return (a.y ?? 0) - (b.y ?? 0);
    });
  }

  getWidgetWidth(widget = {}) {
    return widget.width ?? widget.w ?? this.config.defaultWidgetWidth;
  }

  getWidgetHeight(widget = {}) {
    return widget.height ?? widget.h ?? this.config.defaultWidgetHeight;
  }

  getContainerWidth(container = {}) {
    return container.width ?? container.w ?? 1200;
  }

  getContainerHeight(container = {}) {
    return container.height ?? container.h ?? 800;
  }

  getContainerInnerWidth(container = {}, options = {}) {
    const padding = this.getContainerPadding(container, options);
    return this.getContainerWidth(container) - padding.left - padding.right;
  }

  getContainerInnerHeight(container = {}, options = {}) {
    const padding = this.getContainerPadding(container, options);
    return this.getContainerHeight(container) - padding.top - padding.bottom;
  }

  getContainerOrigin(container = {}) {
    return {
      x: container.x ?? 0,
      y: container.y ?? 0
    };
  }

  getContainerPadding(container = {}, options = {}) {
    const padding =
      options.padding ??
      container.padding ??
      this.config.defaultPadding;

    if (typeof padding === "number") {
      return {
        top: padding,
        right: padding,
        bottom: padding,
        left: padding
      };
    }

    return {
      top: padding.top ?? this.config.defaultPadding,
      right: padding.right ?? this.config.defaultPadding,
      bottom: padding.bottom ?? this.config.defaultPadding,
      left: padding.left ?? this.config.defaultPadding
    };
  }
}