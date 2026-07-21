// VideoWidget.registry.js
import VideoWidget from "./VideoWidget";
import { VideoWidgetSchema, VIDEO_WIDGET_TYPES } from "./VideoWidget.schema";

export const VideoWidgetRegistry = Object.freeze({
  type: "core.video",
  name: "VideoWidget",
  label: "Video Widget",
  component: VideoWidget,
  schema: VideoWidgetSchema,
  allowedTypes: Object.values(VIDEO_WIDGET_TYPES),
  capabilities: Object.freeze({
    staticVideo: true,
    dynamicVideo: true,
    remoteVideo: true,
    assetVideo: true,
    base64Video: true,
    dataBinding: true,
    runtimeBinding: true,
    kpiBinding: true,
    conditionalRendering: true,
    conditionalStyling: true,
    persistence: true,
    history: true,
    clipboard: true,
    layoutEngine: true,
    integrationEngine: true,
    accessibility: true,
    highPerformanceRendering: true,
  }),
});

export default VideoWidgetRegistry;