import React, { cloneElement, isValidElement, useEffect, useMemo, useState } from "react";

function cx(...classes) {
  return classes.filter(Boolean).join(" ");
}

function normalizeItems(children) {
  return React.Children.toArray(children).map((child, index) => {
    const fallbackId = `widget-${index}`;
    const childKey = child?.key ? String(child.key).replace(/^\./, "") : fallbackId;

    return {
      id: childKey,
      child,
      index,
      size:
        isValidElement(child)
          ? child.props?.widgetSize || child.props?.size || child.props?.["data-size"] || "md"
          : "md",
      pinned: isValidElement(child) ? Boolean(child.props?.pinned || child.props?.["data-pinned"]) : false,
    };
  });
}

function reorder(list, sourceId, targetId) {
  const sourceIndex = list.findIndex((item) => item.id === sourceId);
  const targetIndex = list.findIndex((item) => item.id === targetId);

  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return list;

  const next = [...list];
  const [removed] = next.splice(sourceIndex, 1);
  next.splice(targetIndex, 0, removed);
  return next;
}

export default function EnterpriseWidgetGrid({
  children,
  columns = 12,
  density = "compact",
  variant = "dashboard",
  draggable = true,
  storageKey,
  className = "",
}) {
  const normalizedItems = useMemo(() => normalizeItems(children), [children]);
  const [order, setOrder] = useState(() => normalizedItems.map((item) => item.id));
  const [draggedId, setDraggedId] = useState(null);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    if (!storageKey) return;

    try {
      const saved = window.localStorage.getItem(storageKey);
      if (!saved) return;

      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) setOrder(parsed.map(String));
    } catch {
      // localStorage is optional: dashboard must continue working without persistence.
    }
  }, [storageKey]);

  useEffect(() => {
    const ids = normalizedItems.map((item) => item.id);
    setOrder((current) => {
      const retained = current.filter((id) => ids.includes(id));
      const missing = ids.filter((id) => !retained.includes(id));
      return [...retained, ...missing];
    });
  }, [normalizedItems]);

  const orderedItems = useMemo(() => {
    const map = new Map(normalizedItems.map((item) => [item.id, item]));
    return order.map((id) => map.get(id)).filter(Boolean);
  }, [normalizedItems, order]);

  const persistOrder = (nextOrder) => {
    setOrder(nextOrder);

    if (!storageKey) return;

    try {
      window.localStorage.setItem(storageKey, JSON.stringify(nextOrder));
    } catch {
      // Ignore storage failures.
    }
  };

  const handleDrop = (targetId) => {
    if (!draggedId || draggedId === targetId) return;

    const dragged = normalizedItems.find((item) => item.id === draggedId);
    const target = normalizedItems.find((item) => item.id === targetId);

    if (dragged?.pinned || target?.pinned) {
      setDraggedId(null);
      setActiveId(null);
      return;
    }

    const nextItems = reorder(orderedItems, draggedId, targetId);
    persistOrder(nextItems.map((item) => item.id));
    setDraggedId(null);
    setActiveId(null);
  };

  return (
    <div
      className={cx(
        "enterprise-widget-grid",
        "enterprise-dashboard-grid-v4",
        `enterprise-widget-grid--cols-${columns}`,
        `enterprise-widget-grid--density-${density}`,
        `enterprise-widget-grid--variant-${variant}`,
        draggable && "is-draggable",
        className
      )}
    >
      {orderedItems.map((item) => {
        const wrappedChild = isValidElement(item.child)
          ? cloneElement(item.child, {
              className: cx(item.child.props.className, "enterprise-widget-grid__content"),
            })
          : item.child;

        return (
          <section
            key={item.id}
            className={cx(
              "enterprise-widget-grid__item",
              `enterprise-widget-grid__item--${item.size}`,
              draggedId === item.id && "is-dragging",
              activeId === item.id && draggedId !== item.id && "is-drop-target",
              item.pinned && "is-pinned"
            )}
            draggable={draggable && !item.pinned}
            onDragStart={(event) => {
              if (!draggable || item.pinned) return;
              setDraggedId(item.id);
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", item.id);
            }}
            onDragEnter={() => setActiveId(item.id)}
            onDragOver={(event) => {
              if (!draggable || item.pinned) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
            }}
            onDragLeave={() => setActiveId((current) => (current === item.id ? null : current))}
            onDrop={(event) => {
              event.preventDefault();
              handleDrop(item.id);
            }}
            onDragEnd={() => {
              setDraggedId(null);
              setActiveId(null);
            }}
          >
            {draggable ? (
              <div className="enterprise-widget-grid__dragbar" aria-hidden="true">
                <span>⋮⋮</span>
                {item.pinned ? <em>PINNED</em> : <em>DRAG</em>}
              </div>
            ) : null}

            {wrappedChild}
          </section>
        );
      })}
    </div>
  );
}
