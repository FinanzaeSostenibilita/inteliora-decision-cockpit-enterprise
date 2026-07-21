/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Dashboard System / Core
 *
 * DashboardRegistry.js
 *
 * Central enterprise registry for all dashboards.
 * Single Source of Truth for dashboard definitions, metadata,
 * categories, templates, routing, runtime access, permissions,
 * search, filtering, resolving and capability discovery.
 */

class DashboardRegistry {
  constructor() {
    this.dashboards = new Map();
    this.metadata = new Map();
    this.categories = new Map();
    this.templates = new Map();
    this.routes = new Map();
    this.permissions = new Map();
    this.runtimeBindings = new Map();
    this.capabilities = new Map();
    this.aliases = new Map();
    this.indexes = {
      byCategory: new Map(),
      byTemplate: new Map(),
      byTag: new Map(),
      byRoute: new Map(),
      byPermission: new Map()
    };
  }

  registerDashboard(definition) {
    this.assertValidDashboardDefinition(definition);

    const normalized = this.normalizeDashboardDefinition(definition);
    const dashboardId = normalized.id;

    if (this.dashboards.has(dashboardId)) {
      throw new Error(`DashboardRegistry: dashboard "${dashboardId}" is already registered.`);
    }

    this.dashboards.set(dashboardId, normalized);
    this.metadata.set(dashboardId, normalized.metadata);
    this.permissions.set(dashboardId, normalized.permissions);
    this.capabilities.set(dashboardId, normalized.capabilities);
    this.runtimeBindings.set(dashboardId, normalized.runtime);
    this.registerCategoryIndex(normalized);
    this.registerTemplateIndex(normalized);
    this.registerRouteIndex(normalized);
    this.registerTagIndex(normalized);
    this.registerPermissionIndex(normalized);
    this.registerAliases(normalized);

    return normalized;
  }

  unregisterDashboard(dashboardId) {
    const dashboard = this.resolveDashboard(dashboardId);

    if (!dashboard) {
      return false;
    }

    this.dashboards.delete(dashboard.id);
    this.metadata.delete(dashboard.id);
    this.permissions.delete(dashboard.id);
    this.capabilities.delete(dashboard.id);
    this.runtimeBindings.delete(dashboard.id);

    this.removeFromIndexes(dashboard);

    return true;
  }

  hasDashboard(dashboardId) {
    return Boolean(this.resolveDashboard(dashboardId));
  }

  getDashboard(dashboardId) {
    const dashboard = this.resolveDashboard(dashboardId);

    if (!dashboard) {
      throw new Error(`DashboardRegistry: dashboard "${dashboardId}" not found.`);
    }

    return dashboard;
  }

  getAllDashboards() {
    return Array.from(this.dashboards.values());
  }

  getDashboardMetadata(dashboardId) {
    const dashboard = this.getDashboard(dashboardId);
    return this.metadata.get(dashboard.id);
  }

  getDashboardPermissions(dashboardId) {
    const dashboard = this.getDashboard(dashboardId);
    return this.permissions.get(dashboard.id);
  }

  getDashboardCapabilities(dashboardId) {
    const dashboard = this.getDashboard(dashboardId);
    return this.capabilities.get(dashboard.id);
  }

  getDashboardRuntime(dashboardId) {
    const dashboard = this.getDashboard(dashboardId);
    return this.runtimeBindings.get(dashboard.id);
  }

  getDashboardRoute(dashboardId) {
    return this.getDashboard(dashboardId).route;
  }

  getDashboardTemplate(dashboardId) {
    return this.getDashboard(dashboardId).template;
  }

  getDashboardsByCategory(category) {
    return this.getIndexedDashboards(this.indexes.byCategory, category);
  }

  getDashboardsByTemplate(templateId) {
    return this.getIndexedDashboards(this.indexes.byTemplate, templateId);
  }

  getDashboardsByTag(tag) {
    return this.getIndexedDashboards(this.indexes.byTag, tag);
  }

  getDashboardByRoute(route) {
    const dashboardId = this.indexes.byRoute.get(route);
    return dashboardId ? this.getDashboard(dashboardId) : null;
  }

  resolveDashboard(identifier) {
    if (!identifier) {
      return null;
    }

    if (this.dashboards.has(identifier)) {
      return this.dashboards.get(identifier);
    }

    if (this.aliases.has(identifier)) {
      return this.dashboards.get(this.aliases.get(identifier));
    }

    if (this.indexes.byRoute.has(identifier)) {
      return this.dashboards.get(this.indexes.byRoute.get(identifier));
    }

    return null;
  }

  resolveMetadata(identifier) {
    const dashboard = this.resolveDashboard(identifier);
    return dashboard ? this.metadata.get(dashboard.id) : null;
  }

  resolveCapabilities(identifier) {
    const dashboard = this.resolveDashboard(identifier);
    return dashboard ? this.capabilities.get(dashboard.id) : null;
  }

  searchDashboards(query, options = {}) {
    const normalizedQuery = String(query || '').toLowerCase().trim();
    const dashboards = this.getAllDashboards();

    return dashboards.filter((dashboard) => {
      const searchable = [
        dashboard.id,
        dashboard.name,
        dashboard.description,
        dashboard.category,
        dashboard.template,
        dashboard.route,
        ...dashboard.tags
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const matchesQuery = normalizedQuery.length === 0 || searchable.includes(normalizedQuery);
      const matchesFilters = this.matchesDashboardFilters(dashboard, options);

      return matchesQuery && matchesFilters;
    });
  }

  filterDashboards(filters = {}) {
    return this.getAllDashboards().filter((dashboard) =>
      this.matchesDashboardFilters(dashboard, filters)
    );
  }

  canAccessDashboard(dashboardId, context = {}) {
    const permissions = this.getDashboardPermissions(dashboardId);

    if (!permissions || permissions.public === true) {
      return true;
    }

    const userRoles = new Set(context.roles || []);
    const userScopes = new Set(context.scopes || []);

    const requiredRoles = permissions.roles || [];
    const requiredScopes = permissions.scopes || [];

    const roleMatch =
      requiredRoles.length === 0 || requiredRoles.some((role) => userRoles.has(role));

    const scopeMatch =
      requiredScopes.length === 0 || requiredScopes.every((scope) => userScopes.has(scope));

    return roleMatch && scopeMatch;
  }

  listCategories() {
    return Array.from(this.indexes.byCategory.keys());
  }

  listTemplates() {
    return Array.from(this.indexes.byTemplate.keys());
  }

  listRoutes() {
    return Array.from(this.indexes.byRoute.keys());
  }

  exportRegistrySnapshot() {
    return {
      dashboards: this.getAllDashboards(),
      categories: this.listCategories(),
      templates: this.listTemplates(),
      routes: this.listRoutes(),
      total: this.dashboards.size
    };
  }

  normalizeDashboardDefinition(definition) {
    return {
      id: definition.id,
      name: definition.name,
      description: definition.description || '',
      category: definition.category || 'general',
      template: definition.template || null,
      route: definition.route || null,
      tags: Array.isArray(definition.tags) ? definition.tags : [],
      aliases: Array.isArray(definition.aliases) ? definition.aliases : [],
      metadata: {
        title: definition.metadata?.title || definition.name,
        description: definition.metadata?.description || definition.description || '',
        owner: definition.metadata?.owner || null,
        domain: definition.metadata?.domain || null,
        version: definition.metadata?.version || '1.0.0',
        status: definition.metadata?.status || 'active',
        createdAt: definition.metadata?.createdAt || new Date().toISOString(),
        updatedAt: definition.metadata?.updatedAt || new Date().toISOString(),
        ...definition.metadata
      },
      permissions: {
        public: definition.permissions?.public ?? false,
        roles: definition.permissions?.roles || [],
        scopes: definition.permissions?.scopes || [],
        policies: definition.permissions?.policies || [],
        ...definition.permissions
      },
      runtime: {
        mode: definition.runtime?.mode || 'interactive',
        lazy: definition.runtime?.lazy ?? true,
        cacheable: definition.runtime?.cacheable ?? true,
        refreshStrategy: definition.runtime?.refreshStrategy || 'manual',
        contextKeys: definition.runtime?.contextKeys || [],
        ...definition.runtime
      },
      capabilities: {
        widgets: definition.capabilities?.widgets ?? true,
        filters: definition.capabilities?.filters ?? true,
        navigation: definition.capabilities?.navigation ?? true,
        serialization: definition.capabilities?.serialization ?? true,
        versioning: definition.capabilities?.versioning ?? true,
        permissions: definition.capabilities?.permissions ?? true,
        runtime: definition.capabilities?.runtime ?? true,
        events: definition.capabilities?.events ?? true,
        ...definition.capabilities
      },
      layout: definition.layout || null,
      widgets: definition.widgets || [],
      context: definition.context || {},
      events: definition.events || {},
      api: definition.api || {}
    };
  }

  assertValidDashboardDefinition(definition) {
    if (!definition || typeof definition !== 'object') {
      throw new Error('DashboardRegistry: dashboard definition must be an object.');
    }

    if (!definition.id || typeof definition.id !== 'string') {
      throw new Error('DashboardRegistry: dashboard definition requires a valid string id.');
    }

    if (!definition.name || typeof definition.name !== 'string') {
      throw new Error('DashboardRegistry: dashboard definition requires a valid string name.');
    }

    if (definition.widgets && !Array.isArray(definition.widgets)) {
      throw new Error('DashboardRegistry: dashboard widgets must be an array.');
    }

    if (definition.tags && !Array.isArray(definition.tags)) {
      throw new Error('DashboardRegistry: dashboard tags must be an array.');
    }

    if (definition.aliases && !Array.isArray(definition.aliases)) {
      throw new Error('DashboardRegistry: dashboard aliases must be an array.');
    }
  }

  registerCategoryIndex(dashboard) {
    this.addToMultiIndex(this.indexes.byCategory, dashboard.category, dashboard.id);
  }

  registerTemplateIndex(dashboard) {
    if (dashboard.template) {
      this.addToMultiIndex(this.indexes.byTemplate, dashboard.template, dashboard.id);
      this.templates.set(dashboard.template, dashboard.template);
    }
  }

  registerRouteIndex(dashboard) {
    if (!dashboard.route) {
      return;
    }

    if (this.indexes.byRoute.has(dashboard.route)) {
      throw new Error(`DashboardRegistry: route "${dashboard.route}" is already registered.`);
    }

    this.indexes.byRoute.set(dashboard.route, dashboard.id);
    this.routes.set(dashboard.id, dashboard.route);
  }

  registerTagIndex(dashboard) {
    dashboard.tags.forEach((tag) => {
      this.addToMultiIndex(this.indexes.byTag, tag, dashboard.id);
    });
  }

  registerPermissionIndex(dashboard) {
    dashboard.permissions.roles.forEach((role) => {
      this.addToMultiIndex(this.indexes.byPermission, role, dashboard.id);
    });
  }

  registerAliases(dashboard) {
    dashboard.aliases.forEach((alias) => {
      if (this.aliases.has(alias)) {
        throw new Error(`DashboardRegistry: alias "${alias}" is already registered.`);
      }

      this.aliases.set(alias, dashboard.id);
    });
  }

  removeFromIndexes(dashboard) {
    this.removeFromMultiIndex(this.indexes.byCategory, dashboard.category, dashboard.id);

    if (dashboard.template) {
      this.removeFromMultiIndex(this.indexes.byTemplate, dashboard.template, dashboard.id);
    }

    if (dashboard.route) {
      this.indexes.byRoute.delete(dashboard.route);
      this.routes.delete(dashboard.id);
    }

    dashboard.tags.forEach((tag) => {
      this.removeFromMultiIndex(this.indexes.byTag, tag, dashboard.id);
    });

    dashboard.permissions.roles.forEach((role) => {
      this.removeFromMultiIndex(this.indexes.byPermission, role, dashboard.id);
    });

    dashboard.aliases.forEach((alias) => {
      this.aliases.delete(alias);
    });
  }

  addToMultiIndex(index, key, dashboardId) {
    if (!index.has(key)) {
      index.set(key, new Set());
    }

    index.get(key).add(dashboardId);
  }

  removeFromMultiIndex(index, key, dashboardId) {
    if (!index.has(key)) {
      return;
    }

    index.get(key).delete(dashboardId);

    if (index.get(key).size === 0) {
      index.delete(key);
    }
  }

  getIndexedDashboards(index, key) {
    if (!index.has(key)) {
      return [];
    }

    return Array.from(index.get(key)).map((dashboardId) => this.getDashboard(dashboardId));
  }

  matchesDashboardFilters(dashboard, filters = {}) {
    if (filters.category && dashboard.category !== filters.category) {
      return false;
    }

    if (filters.template && dashboard.template !== filters.template) {
      return false;
    }

    if (filters.status && dashboard.metadata.status !== filters.status) {
      return false;
    }

    if (filters.owner && dashboard.metadata.owner !== filters.owner) {
      return false;
    }

    if (filters.domain && dashboard.metadata.domain !== filters.domain) {
      return false;
    }

    if (filters.tag && !dashboard.tags.includes(filters.tag)) {
      return false;
    }

    if (filters.tags && Array.isArray(filters.tags)) {
      const dashboardTags = new Set(dashboard.tags);
      const allTagsMatch = filters.tags.every((tag) => dashboardTags.has(tag));

      if (!allTagsMatch) {
        return false;
      }
    }

    if (filters.capability) {
      if (dashboard.capabilities[filters.capability] !== true) {
        return false;
      }
    }

    if (filters.permissionRole) {
      if (!dashboard.permissions.roles.includes(filters.permissionRole)) {
        return false;
      }
    }

    return true;
  }
}

const dashboardRegistry = new DashboardRegistry();

export { DashboardRegistry };
export default dashboardRegistry;