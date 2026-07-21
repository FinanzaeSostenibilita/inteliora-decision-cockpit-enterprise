import React, { memo, useCallback, useMemo, useState } from "react";
import styles from "./CardWidget.module.css";
import {
  CARD_TYPES,
  CARD_MODES,
  CARD_STATES,
  resolveCardSchema,
  normalizeCardConfig,
} from "./CardWidgetSchema";
import {
  buildCardClassName,
  formatCardValue,
  resolveBindingValue,
  resolveConditionalRules,
  resolveTrendDirection,
  safeInvoke,
} from "./CardWidgetUtils";

const CardWidget = memo(function CardWidget({
  id,
  type = CARD_TYPES.INFO,
  mode = CARD_MODES.DETAILED,
  config = {},
  data = {},
  runtime = {},
  engines = {},
  selected = false,
  disabled = false,
  readonly = false,
  loading = false,
  error = null,
  onEvent,
}) {
  const [expanded, setExpanded] = useState(config.defaultExpanded ?? true);
  const [menuOpen, setMenuOpen] = useState(false);

  const normalized = useMemo(
    () => normalizeCardConfig({ id, type, mode, config }),
    [id, type, mode, config]
  );

  const schema = useMemo(
    () => resolveCardSchema(normalized.type, normalized),
    [normalized]
  );

  const bindings = useMemo(() => {
    return {
      title: resolveBindingValue(normalized.title, data, runtime),
      subtitle: resolveBindingValue(normalized.subtitle, data, runtime),
      value: resolveBindingValue(normalized.value, data, runtime),
      delta: resolveBindingValue(normalized.delta, data, runtime),
      progress: resolveBindingValue(normalized.progress, data, runtime),
      description: resolveBindingValue(normalized.description, data, runtime),
      status: resolveBindingValue(normalized.status, data, runtime),
      badge: resolveBindingValue(normalized.badge, data, runtime),
      media: resolveBindingValue(normalized.media, data, runtime),
      footer: resolveBindingValue(normalized.footer, data, runtime),
    };
  }, [normalized, data, runtime]);

  const conditional = useMemo(
    () => resolveConditionalRules(normalized.conditions, bindings, data, runtime),
    [normalized.conditions, bindings, data, runtime]
  );

  const state = useMemo(() => {
    if (loading) return CARD_STATES.LOADING;
    if (error) return CARD_STATES.ERROR;
    if (disabled) return CARD_STATES.DISABLED;
    if (readonly) return CARD_STATES.READONLY;
    if (selected) return CARD_STATES.SELECTED;
    if (conditional.hidden) return CARD_STATES.HIDDEN;
    if (!bindings.value && normalized.emptyWhenNoValue) return CARD_STATES.EMPTY;
    return CARD_STATES.READY;
  }, [loading, error, disabled, readonly, selected, conditional, bindings.value, normalized.emptyWhenNoValue]);

  const className = buildCardClassName(styles, {
    type: normalized.type,
    mode: normalized.mode,
    state,
    compact: normalized.mode === CARD_MODES.COMPACT,
    expanded,
    severity: conditional.severity || normalized.severity,
    customClassName: normalized.className,
  });

  const emit = useCallback(
    (eventName, payload = {}) => {
      const event = {
        source: "CardWidget",
        widgetId: normalized.id,
        type: normalized.type,
        event: eventName,
        timestamp: new Date().toISOString(),
        payload,
      };

      safeInvoke(onEvent, event);
      safeInvoke(runtime?.emit, eventName, event);
      safeInvoke(engines?.runtime?.emit, eventName, event);
      safeInvoke(engines?.history?.record, {
        action: eventName,
        widgetId: normalized.id,
        payload,
      });
    },
    [normalized.id, normalized.type, onEvent, runtime, engines]
  );

  const handleToggleExpand = useCallback(() => {
    if (disabled || readonly) return;
    setExpanded((prev) => {
      const next = !prev;
      emit(next ? "card.expand" : "card.collapse", { expanded: next });
      return next;
    });
  }, [disabled, readonly, emit]);

  const handleAction = useCallback(
    (action) => {
      if (disabled || readonly || !action) return;

      emit("card.action", { action });

      safeInvoke(action.handler, {
        id: normalized.id,
        type: normalized.type,
        data,
        runtime,
        engines,
        action,
      });

      if (action.persist) {
        safeInvoke(engines?.persistence?.saveWidgetState, normalized.id, {
          lastAction: action.key,
          timestamp: new Date().toISOString(),
        });
      }
    },
    [disabled, readonly, emit, normalized.id, normalized.type, data, runtime, engines]
  );

  const handleCopy = useCallback(() => {
    const payload = {
      id: normalized.id,
      type: normalized.type,
      config: normalized,
      data,
    };

    safeInvoke(engines?.clipboard?.copy, payload);
    emit("card.copy", payload);
  }, [engines, emit, normalized, data]);

  if (state === CARD_STATES.HIDDEN) return null;

  return (
    <article
      id={normalized.id}
      className={className}
      style={conditional.style}
      aria-busy={state === CARD_STATES.LOADING}
      aria-disabled={disabled}
      data-widget="CardWidget"
      data-card-type={normalized.type}
      data-card-state={state}
      draggable={normalized.draggable && !disabled}
      onDragStart={(event) => {
        event.dataTransfer.setData("application/inteliora-card", normalized.id);
        emit("card.drag.start");
      }}
      onClick={() => emit("card.select")}
    >
      <header className={styles.header}>
        <div className={styles.headerMain}>
          {normalized.icon && <span className={styles.icon}>{normalized.icon}</span>}

          <div className={styles.heading}>
            <h3 className={styles.title}>{bindings.title || schema.label}</h3>
            {bindings.subtitle && <p className={styles.subtitle}>{bindings.subtitle}</p>}
          </div>
        </div>

        <div className={styles.headerActions}>
          {bindings.badge && <span className={styles.badge}>{bindings.badge}</span>}

          {bindings.status && (
            <span className={`${styles.status} ${styles[`status_${bindings.status}`] || ""}`}>
              {bindings.status}
            </span>
          )}

          {normalized.expandable && (
            <button
              type="button"
              className={styles.iconButton}
              onClick={(event) => {
                event.stopPropagation();
                handleToggleExpand();
              }}
              aria-expanded={expanded}
              disabled={disabled}
            >
              {expanded ? "−" : "+"}
            </button>
          )}

          {normalized.contextMenu?.length > 0 && (
            <button
              type="button"
              className={styles.iconButton}
              onClick={(event) => {
                event.stopPropagation();
                setMenuOpen((prev) => !prev);
              }}
              disabled={disabled}
              aria-label="Card context menu"
            >
              ⋯
            </button>
          )}
        </div>

        {menuOpen && (
          <nav className={styles.contextMenu}>
            {normalized.contextMenu.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setMenuOpen(false);
                  if (item.key === "copy") handleCopy();
                  else handleAction(item);
                }}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {state === CARD_STATES.LOADING && <div className={styles.state}>Caricamento dati…</div>}

      {state === CARD_STATES.ERROR && (
        <div className={styles.error}>
          {typeof error === "string" ? error : "Errore nel rendering della card"}
        </div>
      )}

      {state === CARD_STATES.EMPTY && <div className={styles.state}>{normalized.emptyLabel}</div>}

      {state !== CARD_STATES.LOADING &&
        state !== CARD_STATES.ERROR &&
        state !== CARD_STATES.EMPTY && (
          <>
            <section className={styles.body} hidden={!expanded && normalized.expandable}>
              {bindings.media && (
                <div className={styles.media}>
                  <img src={bindings.media.src} alt={bindings.media.alt || bindings.title || ""} />
                </div>
              )}

              <div className={styles.valueRow}>
                {bindings.value !== undefined && bindings.value !== null && (
                  <strong className={styles.value}>
                    {formatCardValue(bindings.value, normalized.format)}
                  </strong>
                )}

                {bindings.delta !== undefined && bindings.delta !== null && (
                  <span
                    className={`${styles.delta} ${
                      styles[`trend_${resolveTrendDirection(bindings.delta)}`]
                    }`}
                  >
                    {formatCardValue(bindings.delta, normalized.deltaFormat)}
                  </span>
                )}
              </div>

              {bindings.progress !== undefined && bindings.progress !== null && (
                <div className={styles.progressWrap}>
                  <div
                    className={styles.progress}
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Number(bindings.progress)}
                  >
                    <span style={{ width: `${Math.max(0, Math.min(100, Number(bindings.progress)))}%` }} />
                  </div>
                </div>
              )}

              {bindings.description && (
                <p className={styles.description}>{bindings.description}</p>
              )}

              {normalized.render && (
                <div className={styles.custom}>
                  {normalized.render({
                    id: normalized.id,
                    type: normalized.type,
                    config: normalized,
                    data,
                    runtime,
                    engines,
                    bindings,
                    state,
                  })}
                </div>
              )}
            </section>

            {normalized.actions?.length > 0 && (
              <footer className={styles.footer}>
                <div className={styles.footerText}>{bindings.footer}</div>

                <div className={styles.actions}>
                  {normalized.actions.map((action) => (
                    <button
                      key={action.key}
                      type="button"
                      className={styles.actionButton}
                      disabled={disabled || action.disabled}
                      onClick={(event) => {
                        event.stopPropagation();
                        handleAction(action);
                      }}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              </footer>
            )}
          </>
        )}
    </article>
  );
});

export default CardWidget;