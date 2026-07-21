export const DASHBOARD_ENGINE_VERSION = 'M1-Dashboard-Engine-V3';

export function makeEngineKey(page = 'home', dashboardId = 'executive-default', suffix = 'layout') {
  return `inteliora-dashboard-engine-v3:${page || 'home'}:${dashboardId || 'executive-default'}:${suffix}`;
}

export function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (_) {
    return fallback;
  }
}

export function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (_) {
    return false;
  }
}

export function normalizeGridItems(items = []) {
  if (!Array.isArray(items)) return [];
  return items
    .filter(item => item && item.id)
    .map((item, index) => ({
      id: String(item.id),
      title: item.title || 'Widget dashboard',
      x: Number.isFinite(Number(item.x)) ? Math.max(0, Math.min(11, Number(item.x))) : (index * 4) % 12,
      y: Number.isFinite(Number(item.y)) ? Math.max(0, Number(item.y)) : Math.floor(index / 3),
      w: Number.isFinite(Number(item.w)) ? Math.max(2, Math.min(12, Number(item.w))) : 4,
      h: Number.isFinite(Number(item.h)) ? Math.max(2, Math.min(8, Number(item.h))) : 3,
      size: item.size || 'normal',
      locked: Boolean(item.locked),
      updatedAt: item.updatedAt || new Date().toISOString()
    }));
}

export function createGridSnapshot({ page, dashboardId, order = [], hidden = [], synthetic = [], sizes = {}, grid = [], profile = {}, sharing = {} }) {
  return {
    engine: 'Inteliora Dashboard Engine',
    engineVersion: DASHBOARD_ENGINE_VERSION,
    page: page || 'home',
    dashboardId: dashboardId || 'executive-default',
    exportedAt: new Date().toISOString(),
    layout: {
      order: Array.isArray(order) ? order : [],
      hidden: Array.isArray(hidden) ? hidden : [],
      synthetic: Array.isArray(synthetic) ? synthetic : [],
      sizes: sizes && typeof sizes === 'object' ? sizes : {},
      grid: normalizeGridItems(grid),
      profile: profile && typeof profile === 'object' ? profile : {},
      sharing: sharing && typeof sharing === 'object' ? sharing : {}
    }
  };
}

export function getGridMetrics(grid = []) {
  const normalized = normalizeGridItems(grid);
  const occupiedArea = normalized.reduce((sum, item) => sum + item.w * item.h, 0);
  const maxRow = normalized.reduce((max, item) => Math.max(max, item.y + item.h), 0);
  const density = maxRow ? Math.min(100, Math.round((occupiedArea / (maxRow * 12)) * 100)) : 0;
  return {
    widgets: normalized.length,
    rows: maxRow,
    occupiedArea,
    density,
    engineVersion: DASHBOARD_ENGINE_VERSION
  };
}
