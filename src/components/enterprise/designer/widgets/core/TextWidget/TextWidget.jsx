import React, { memo } from "react";
import { useEnterpriseTextWidget } from "./TextWidget.hooks";
import { renderEnterpriseText } from "./TextWidget.renderer";
import "./TextWidget.styles.css";

const TextWidget = memo(function TextWidget(props) {
  const vm = useEnterpriseTextWidget(props);

  return (
    <div
      id={vm.domId}
      className={vm.className}
      style={vm.style}
      role={vm.role}
      aria-label={vm.ariaLabel}
      aria-disabled={vm.disabled || undefined}
      data-widget-id={vm.id}
      data-widget-type="TextWidget"
      data-variant={vm.variant}
      data-mode={vm.mode}
      data-state={vm.state}
      onClick={vm.events.onClick}
      onDoubleClick={vm.events.onDoubleClick}
      onMouseEnter={vm.events.onMouseEnter}
      onMouseLeave={vm.events.onMouseLeave}
      onFocus={vm.events.onFocus}
      onBlur={vm.events.onBlur}
      tabIndex={vm.tabIndex}
    >
      {renderEnterpriseText(vm)}
    </div>
  );
});

export default TextWidget;