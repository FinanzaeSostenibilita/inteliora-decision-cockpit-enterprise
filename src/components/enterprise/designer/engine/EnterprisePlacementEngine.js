const DEFAULT_WIDTH = 320;
const DEFAULT_HEIGHT = 220;

export function createWidgetPlacement(widget = {}, position = {}, config = {}) {
    return {
        ...widget,

        x: position.x ?? 0,
        y: position.y ?? 0,

        width: position.width ?? DEFAULT_WIDTH,
        height: position.height ?? DEFAULT_HEIGHT,

        rotation: position.rotation ?? 0,

        locked: widget.locked ?? false,
        visible: widget.visible ?? true
    };
}

export function moveWidgetPlacement(widget, delta = {}, config = {}) {

    return {
        ...widget,

        x: widget.x + (delta.dx ?? 0),
        y: widget.y + (delta.dy ?? 0)
    };

}

export function resizeWidgetPlacement(widget, resize = {}, config = {}) {

    return {

        ...widget,

        width: Math.max(
            config.minWidth ?? 120,
            widget.width + (resize.dw ?? 0)
        ),

        height: Math.max(
            config.minHeight ?? 80,
            widget.height + (resize.dh ?? 0)
        )
    };

}

export function normalizeWidgetPlacement(widget, config = {}) {

    const canvasWidth = config.canvasWidth ?? 3000;
    const canvasHeight = config.canvasHeight ?? 3000;

    return {

        ...widget,

        x: Math.max(
            0,
            Math.min(widget.x, canvasWidth - widget.width)
        ),

        y: Math.max(
            0,
            Math.min(widget.y, canvasHeight - widget.height)
        )
    };

}

export function clonePlacement(widget) {

    return JSON.parse(JSON.stringify(widget));

}

export function updatePlacement(widget, values = {}) {

    return {

        ...widget,

        ...values
    };

}

export default {

    createWidgetPlacement,
    moveWidgetPlacement,
    resizeWidgetPlacement,
    normalizeWidgetPlacement,
    clonePlacement,
    updatePlacement

};