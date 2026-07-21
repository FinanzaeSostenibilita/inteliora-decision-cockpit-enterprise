import React from "react";
import { sanitizeHtml } from "./TextWidget.utils";

function renderIcon(icon) {
  if (!icon) return null;

  return (
    <span className="idc-text-widget__icon" aria-hidden="true">
      {icon}
    </span>
  );
}

function renderBadge(badge) {
  if (!badge) return null;

  return (
    <span className="idc-text-widget__badge">
      {typeof badge === "string" ? badge : badge.label}
    </span>
  );
}

function renderStatusIndicator(statusIndicator) {
  if (!statusIndicator) return null;

  return (
    <span
      className="idc-text-widget__status-indicator"
      data-status={statusIndicator.status || statusIndicator}
      aria-hidden="true"
    />
  );
}

function renderMarkdown(value) {
  const safe = sanitizeHtml(value)
    .replace(/^### (.*$)/gim, "<h3>$1</h3>")
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/^# (.*$)/gim, "<h1>$1</h1>")
    .replace(/\*\*(.*?)\*\*/gim, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/gim, "<em>$1</em>")
    .replace(/\n/gim, "<br />");

  return (
    <span
      className="idc-text-widget__content idc-text-widget__content--markdown"
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}

function renderHtmlSafe(value) {
  return (
    <span
      className="idc-text-widget__content idc-text-widget__content--html"
      dangerouslySetInnerHTML={{ __html: sanitizeHtml(value) }}
    />
  );
}

export function renderEnterpriseText(vm) {
  if (!vm.visible) return null;

  const content =
    vm.markdown || vm.textType === "markdown"
      ? renderMarkdown(vm.value)
      : vm.htmlSafe || vm.textType === "htmlSafe"
        ? renderHtmlSafe(vm.value)
        : (
          <span className="idc-text-widget__content">
            {vm.value}
          </span>
        );

  return (
    <>
      {renderStatusIndicator(vm.statusIndicator)}
      {renderIcon(vm.icon)}
      {content}
      {renderBadge(vm.badge)}
    </>
  );
}