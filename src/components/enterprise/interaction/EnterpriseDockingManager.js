/**
 * Inteliora® Enterprise Docking Manager
 *
 * Gestisce:
 * - Docking
 * - Snap
 * - Auto Alignment
 * - Magnetic Borders
 * *
 * Framework indipendente.
 */

export default class EnterpriseDockingManager {

    constructor(options = {}) {

        this.threshold = options.threshold ?? 18;

        this.widgets = [];

    }

    setWidgets(widgets = []) {

        this.widgets = [...widgets];

    }

    setThreshold(value) {

        this.threshold = value;

    }

    dock(layout) {

        const result = { ...layout };

        this.widgets.forEach(widget => {

            if (widget.id === layout.id) return;

            this.alignHorizontal(result, widget);

            this.alignVertical(result, widget);

        });

        return result;

    }

    alignHorizontal(layout, target) {

        if (Math.abs(layout.x - target.x) <= this.threshold) {

            layout.x = target.x;

        }

        const right = target.x + target.width;

        if (Math.abs(layout.x - right) <= this.threshold) {

            layout.x = right;

        }

    }

    alignVertical(layout, target) {

        if (Math.abs(layout.y - target.y) <= this.threshold) {

            layout.y = target.y;

        }

        const bottom = target.y + target.height;

        if (Math.abs(layout.y - bottom) <= this.threshold) {

            layout.y = bottom;

        }

    }

    snapToGrid(layout, grid = 24) {

        return {

            ...layout,

            x: Math.round(layout.x / grid) * grid,

            y: Math.round(layout.y / grid) * grid,

            width: Math.round(layout.width / grid) * grid,

            height: Math.round(layout.height / grid) * grid

        };

    }

    clear() {

        this.widgets = [];

    }

}