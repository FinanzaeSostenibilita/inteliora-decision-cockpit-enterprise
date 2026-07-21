/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Dashboard System - DashboardSerializer
 *
 * Enterprise-grade dashboard serialization engine.
 */

class DashboardSerializer {
  static DEFAULT_SCHEMA_VERSION = '1.0.0';

  static serializerRegistry = new Map();

  static migrationRegistry = new Map();

  static pipeline = {
    beforeSerialize: [],
    afterSerialize: [],
    beforeDeserialize: [],
    afterDeserialize: [],
  };

  static registerSerializer(type, serializer) {
    if (!type || typeof type !== 'string') {
      throw new Error('DashboardSerializer.registerSerializer: invalid serializer type.');
    }

    if (!serializer || typeof serializer.serialize !== 'function') {
      throw new Error(`DashboardSerializer.registerSerializer: serializer for "${type}" must expose serialize().`);
    }

    this.serializerRegistry.set(type, serializer);
  }

  static registerMigration(fromVersion, toVersion, migrationFn) {
    if (!fromVersion || !toVersion || typeof migrationFn !== 'function') {
      throw new Error('DashboardSerializer.registerMigration: invalid migration definition.');
    }

    this.migrationRegistry.set(`${fromVersion}->${toVersion}`, migrationFn);
  }

  static registerPipelineHook(stage, hookFn) {
    if (!this.pipeline[stage]) {
      throw new Error(`DashboardSerializer.registerPipelineHook: unsupported stage "${stage}".`);
    }

    if (typeof hookFn !== 'function') {
      throw new Error('DashboardSerializer.registerPipelineHook: hook must be a function.');
    }

    this.pipeline[stage].push(hookFn);
  }

  static serializeDashboard(dashboard, options = {}) {
    const startedAt = new Date().toISOString();

    try {
      this.#assertDashboard(dashboard);

      let normalized = this.normalizeDashboard(dashboard);

      normalized = this.#runPipeline('beforeSerialize', normalized, options);

      const payload = {
        schemaVersion: options.schemaVersion || this.DEFAULT_SCHEMA_VERSION,
        exportedAt: startedAt,
        type: 'inteliora.dashboard',
        metadata: this.serializeMetadata(normalized.metadata),
        configuration: this.serializeConfiguration(normalized.configuration),
        layout: this.serializeLayout(normalized.layout),
        widgets: this.serializeWidgets(normalized.widgets),
        datasource: this.serializeDatasource(normalized.datasource),
        bindings: this.serializeBindings(normalized.bindings),
        events: this.serializeEvents(normalized.events),
        lifecycle: this.serializeLifecycle(normalized.lifecycle),
        responsive: this.serializeResponsive(normalized.responsive),
        runtime: this.serializeRuntime(normalized.runtime),
        state: this.serializeState(normalized.state),
        versions: this.serializeVersions(normalized.versions),
        snapshot: options.includeSnapshot ? this.serializeSnapshot(normalized) : null,
      };

      const sanitized = this.sanitize(payload);
      const checksum = this.generateChecksum(sanitized);

      let result = {
        ...sanitized,
        integrity: {
          checksum,
          algorithm: 'sha256-lite',
          generatedAt: new Date().toISOString(),
        },
        report: this.createSerializationReport(sanitized, startedAt),
      };

      result = this.#runPipeline('afterSerialize', result, options);

      return options.compress ? this.compress(result) : result;
    } catch (error) {
      return this.#handleError('serializeDashboard', error, options);
    }
  }

  static deserializeDashboard(serializedDashboard, options = {}) {
    const startedAt = new Date().toISOString();

    try {
      const payload = options.compressed
        ? this.decompress(serializedDashboard)
        : this.deepClone(serializedDashboard);

      this.#assertSerializedDashboard(payload);

      if (options.verifyIntegrity !== false) {
        this.verifyChecksum(payload);
      }

      let migrated = this.migrateToCurrentVersion(payload, options.targetSchemaVersion || this.DEFAULT_SCHEMA_VERSION);

      migrated = this.#runPipeline('beforeDeserialize', migrated, options);

      const dashboard = {
        id: migrated.metadata?.id,
        name: migrated.metadata?.name,
        description: migrated.metadata?.description,
        metadata: this.deserializeMetadata(migrated.metadata),
        configuration: this.deserializeConfiguration(migrated.configuration),
        layout: this.deserializeLayout(migrated.layout),
        widgets: this.deserializeWidgets(migrated.widgets),
        datasource: this.deserializeDatasource(migrated.datasource),
        bindings: this.deserializeBindings(migrated.bindings),
        events: this.deserializeEvents(migrated.events),
        lifecycle: this.deserializeLifecycle(migrated.lifecycle),
        responsive: this.deserializeResponsive(migrated.responsive),
        runtime: this.deserializeRuntime(migrated.runtime),
        state: this.deserializeState(migrated.state),
        versions: this.deserializeVersions(migrated.versions),
      };

      const denormalized = this.denormalizeDashboard(dashboard);

      const result = this.#runPipeline('afterDeserialize', denormalized, {
        ...options,
        report: this.createDeserializationReport(migrated, startedAt),
      });

      return result;
    } catch (error) {
      return this.#handleError('deserializeDashboard', error, options);
    }
  }

  static serializeWidgets(widgets = []) {
    if (!Array.isArray(widgets)) return [];

    return widgets.map((widget) => this.serializeWidget(widget));
  }

  static serializeWidget(widget) {
    if (!widget || typeof widget !== 'object') {
      throw new Error('DashboardSerializer.serializeWidget: invalid widget.');
    }

    const customSerializer = this.serializerRegistry.get(widget.type);

    if (customSerializer) {
      return this.sanitize(customSerializer.serialize(widget));
    }

    return this.sanitize({
      id: widget.id,
      type: widget.type,
      name: widget.name || null,
      props: this.deepClone(widget.props || {}),
      configuration: this.deepClone(widget.configuration || {}),
      layout: this.deepClone(widget.layout || {}),
      bindings: this.deepClone(widget.bindings || {}),
      events: this.deepClone(widget.events || {}),
      lifecycle: this.deepClone(widget.lifecycle || {}),
      validation: this.deepClone(widget.validation || {}),
      runtime: this.deepClone(widget.runtime || {}),
      state: this.deepClone(widget.state || {}),
      metadata: this.deepClone(widget.metadata || {}),
    });
  }

  static deserializeWidgets(widgets = []) {
    if (!Array.isArray(widgets)) return [];

    return widgets.map((widget) => this.deserializeWidget(widget));
  }

  static deserializeWidget(widget) {
    const customSerializer = this.serializerRegistry.get(widget.type);

    if (customSerializer && typeof customSerializer.deserialize === 'function') {
      return customSerializer.deserialize(widget);
    }

    return this.denormalizeData(widget);
  }

  static serializeLayout(layout = {}) {
    return this.sanitize({
      type: layout.type || 'grid',
      grid: this.deepClone(layout.grid || {}),
      areas: this.deepClone(layout.areas || []),
      breakpoints: this.deepClone(layout.breakpoints || {}),
      constraints: this.deepClone(layout.constraints || {}),
      alignment: this.deepClone(layout.alignment || {}),
      spacing: this.deepClone(layout.spacing || {}),
    });
  }

  static deserializeLayout(layout = {}) {
    return this.denormalizeData(layout);
  }

  static serializeDatasource(datasource = {}) {
    return this.sanitize({
      providers: this.deepClone(datasource.providers || []),
      connections: this.deepClone(datasource.connections || []),
      queries: this.deepClone(datasource.queries || []),
      cache: this.deepClone(datasource.cache || {}),
      refresh: this.deepClone(datasource.refresh || {}),
      security: this.deepClone(datasource.security || {}),
    });
  }

  static deserializeDatasource(datasource = {}) {
    return this.denormalizeData(datasource);
  }

  static serializeBindings(bindings = {}) {
    return this.sanitize({
      widgetBindings: this.deepClone(bindings.widgetBindings || {}),
      datasourceBindings: this.deepClone(bindings.datasourceBindings || {}),
      layoutBindings: this.deepClone(bindings.layoutBindings || {}),
      eventBindings: this.deepClone(bindings.eventBindings || {}),
      computedBindings: this.deepClone(bindings.computedBindings || {}),
    });
  }

  static deserializeBindings(bindings = {}) {
    return this.denormalizeData(bindings);
  }

  static serializeEvents(events = {}) {
    return this.sanitize({
      dashboardEvents: this.deepClone(events.dashboardEvents || []),
      widgetEvents: this.deepClone(events.widgetEvents || []),
      lifecycleEvents: this.deepClone(events.lifecycleEvents || []),
      customEvents: this.deepClone(events.customEvents || []),
    });
  }

  static deserializeEvents(events = {}) {
    return this.denormalizeData(events);
  }

  static serializeLifecycle(lifecycle = {}) {
    return this.sanitize({
      createdAt: lifecycle.createdAt || null,
      updatedAt: lifecycle.updatedAt || null,
      mountedAt: lifecycle.mountedAt || null,
      destroyedAt: lifecycle.destroyedAt || null,
      status: lifecycle.status || 'inactive',
      hooks: this.deepClone(lifecycle.hooks || {}),
    });
  }

  static deserializeLifecycle(lifecycle = {}) {
    return this.denormalizeData(lifecycle);
  }

  static serializeResponsive(responsive = {}) {
    return this.sanitize({
      enabled: responsive.enabled !== false,
      breakpoints: this.deepClone(responsive.breakpoints || {}),
      rules: this.deepClone(responsive.rules || []),
      visibility: this.deepClone(responsive.visibility || {}),
      adaptiveLayout: this.deepClone(responsive.adaptiveLayout || {}),
    });
  }

  static deserializeResponsive(responsive = {}) {
    return this.denormalizeData(responsive);
  }

  static serializeMetadata(metadata = {}) {
    return this.sanitize({
      id: metadata.id || null,
      name: metadata.name || 'Untitled Dashboard',
      description: metadata.description || '',
      owner: metadata.owner || null,
      tags: Array.isArray(metadata.tags) ? metadata.tags : [],
      domain: metadata.domain || null,
      createdBy: metadata.createdBy || null,
      updatedBy: metadata.updatedBy || null,
    });
  }

  static deserializeMetadata(metadata = {}) {
    return this.denormalizeData(metadata);
  }

  static serializeConfiguration(configuration = {}) {
    return this.sanitize({
      theme: this.deepClone(configuration.theme || {}),
      permissions: this.deepClone(configuration.permissions || {}),
      features: this.deepClone(configuration.features || {}),
      behavior: this.deepClone(configuration.behavior || {}),
      rendering: this.deepClone(configuration.rendering || {}),
      validation: this.deepClone(configuration.validation || {}),
    });
  }

  static deserializeConfiguration(configuration = {}) {
    return this.denormalizeData(configuration);
  }

  static serializeRuntime(runtime = {}) {
    return this.sanitize({
      mode: runtime.mode || 'design',
      environment: runtime.environment || 'enterprise',
      flags: this.deepClone(runtime.flags || {}),
      context: this.deepClone(runtime.context || {}),
      performance: this.deepClone(runtime.performance || {}),
      dependencies: this.deepClone(runtime.dependencies || {}),
    });
  }

  static deserializeRuntime(runtime = {}) {
    return this.denormalizeData(runtime);
  }

  static serializeState(state = {}) {
    return this.sanitize({
      selectedWidgetId: state.selectedWidgetId || null,
      activeBreakpoint: state.activeBreakpoint || null,
      filters: this.deepClone(state.filters || {}),
      variables: this.deepClone(state.variables || {}),
      ui: this.deepClone(state.ui || {}),
      data: this.deepClone(state.data || {}),
    });
  }

  static deserializeState(state = {}) {
    return this.denormalizeData(state);
  }

  static serializeSnapshot(dashboard) {
    return this.sanitize({
      capturedAt: new Date().toISOString(),
      dashboardId: dashboard.metadata?.id || dashboard.id || null,
      widgetCount: Array.isArray(dashboard.widgets) ? dashboard.widgets.length : 0,
      layoutType: dashboard.layout?.type || 'grid',
      state: this.deepClone(dashboard.state || {}),
      runtime: this.deepClone(dashboard.runtime || {}),
    });
  }

  static serializeVersions(versions = {}) {
    return this.sanitize({
      schemaVersion: versions.schemaVersion || this.DEFAULT_SCHEMA_VERSION,
      dashboardVersion: versions.dashboardVersion || '1.0.0',
      revision: versions.revision || 1,
      history: Array.isArray(versions.history) ? versions.history : [],
      compatibility: this.deepClone(versions.compatibility || {}),
    });
  }

  static deserializeVersions(versions = {}) {
    return this.denormalizeData(versions);
  }

  static exportJSON(dashboard, options = {}) {
    const serialized = this.serializeDashboard(dashboard, options);
    return JSON.stringify(serialized, null, options.pretty === false ? 0 : 2);
  }

  static importJSON(json, options = {}) {
    if (typeof json !== 'string') {
      throw new Error('DashboardSerializer.importJSON: json must be a string.');
    }

    return this.deserializeDashboard(JSON.parse(json), options);
  }

  static normalizeDashboard(dashboard) {
    return {
      id: dashboard.id || dashboard.metadata?.id || this.#createId('dashboard'),
      metadata: {
        ...(dashboard.metadata || {}),
        id: dashboard.metadata?.id || dashboard.id || this.#createId('dashboard'),
        name: dashboard.metadata?.name || dashboard.name || 'Untitled Dashboard',
        description: dashboard.metadata?.description || dashboard.description || '',
      },
      configuration: dashboard.configuration || {},
      layout: dashboard.layout || {},
      widgets: Array.isArray(dashboard.widgets) ? dashboard.widgets : [],
      datasource: dashboard.datasource || {},
      bindings: dashboard.bindings || {},
      events: dashboard.events || {},
      lifecycle: dashboard.lifecycle || {},
      responsive: dashboard.responsive || {},
      runtime: dashboard.runtime || {},
      state: dashboard.state || {},
      versions: dashboard.versions || {},
    };
  }

  static denormalizeDashboard(dashboard) {
    return {
      ...dashboard,
      id: dashboard.metadata?.id || dashboard.id,
      name: dashboard.metadata?.name || dashboard.name,
      description: dashboard.metadata?.description || dashboard.description,
    };
  }

  static normalizeData(data) {
    return this.sanitize(this.deepClone(data));
  }

  static denormalizeData(data) {
    return this.deepClone(data);
  }

  static sanitize(data) {
    if (Array.isArray(data)) {
      return data.map((item) => this.sanitize(item));
    }

    if (data && typeof data === 'object') {
      const sanitized = {};

      Object.entries(data).forEach(([key, value]) => {
        if (typeof value === 'function') return;
        if (typeof value === 'undefined') return;
        if (key.startsWith('__')) return;

        sanitized[key] = this.sanitize(value);
      });

      return sanitized;
    }

    return data;
  }

  static deepClone(data) {
    if (data === null || typeof data !== 'object') return data;

    if (data instanceof Date) {
      return new Date(data.getTime()).toISOString();
    }

    if (Array.isArray(data)) {
      return data.map((item) => this.deepClone(item));
    }

    const clone = {};

    Object.entries(data).forEach(([key, value]) => {
      clone[key] = this.deepClone(value);
    });

    return clone;
  }

  static compress(data) {
    const json = JSON.stringify(data);

    if (typeof btoa === 'function') {
      return btoa(unescape(encodeURIComponent(json)));
    }

    if (typeof Buffer !== 'undefined') {
      return Buffer.from(json, 'utf8').toString('base64');
    }

    return json;
  }

  static decompress(compressedData) {
    if (typeof compressedData !== 'string') {
      throw new Error('DashboardSerializer.decompress: compressed data must be a string.');
    }

    let json;

    if (typeof atob === 'function') {
      json = decodeURIComponent(escape(atob(compressedData)));
    } else if (typeof Buffer !== 'undefined') {
      json = Buffer.from(compressedData, 'base64').toString('utf8');
    } else {
      json = compressedData;
    }

    return JSON.parse(json);
  }

  static generateChecksum(data) {
    const json = JSON.stringify({
      ...data,
      integrity: undefined,
      report: undefined,
    });

    let hash = 0;

    for (let i = 0; i < json.length; i += 1) {
      hash = (hash << 5) - hash + json.charCodeAt(i);
      hash |= 0;
    }

    return Math.abs(hash).toString(16);
  }

  static verifyChecksum(payload) {
    if (!payload.integrity?.checksum) return true;

    const expected = payload.integrity.checksum;
    const actual = this.generateChecksum(payload);

    if (expected !== actual) {
      throw new Error('DashboardSerializer.verifyChecksum: integrity checksum mismatch.');
    }

    return true;
  }

  static migrateToCurrentVersion(payload, targetVersion) {
    const currentVersion = payload.schemaVersion || this.DEFAULT_SCHEMA_VERSION;

    if (currentVersion === targetVersion) {
      return payload;
    }

    const directMigration = this.migrationRegistry.get(`${currentVersion}->${targetVersion}`);

    if (!directMigration) {
      return {
        ...payload,
        schemaVersion: targetVersion,
        compatibility: {
          backwardCompatible: true,
          forwardCompatible: true,
          migratedImplicitly: true,
          fromVersion: currentVersion,
          toVersion: targetVersion,
        },
      };
    }

    const migrated = directMigration(this.deepClone(payload));

    return {
      ...migrated,
      schemaVersion: targetVersion,
    };
  }

  static createSerializationReport(payload, startedAt) {
    return {
      operation: 'serialize',
      startedAt,
      completedAt: new Date().toISOString(),
      schemaVersion: payload.schemaVersion,
      widgetCount: Array.isArray(payload.widgets) ? payload.widgets.length : 0,
      hasDatasource: Boolean(payload.datasource),
      hasBindings: Boolean(payload.bindings),
      hasResponsiveRules: Boolean(payload.responsive?.rules?.length),
      status: 'success',
    };
  }

  static createDeserializationReport(payload, startedAt) {
    return {
      operation: 'deserialize',
      startedAt,
      completedAt: new Date().toISOString(),
      schemaVersion: payload.schemaVersion,
      widgetCount: Array.isArray(payload.widgets) ? payload.widgets.length : 0,
      status: 'success',
    };
  }

  static #runPipeline(stage, payload, options) {
    return this.pipeline[stage].reduce((currentPayload, hook) => {
      const result = hook(currentPayload, options);
      return result || currentPayload;
    }, payload);
  }

  static #assertDashboard(dashboard) {
    if (!dashboard || typeof dashboard !== 'object') {
      throw new Error('DashboardSerializer: dashboard must be an object.');
    }
  }

  static #assertSerializedDashboard(payload) {
    if (!payload || typeof payload !== 'object') {
      throw new Error('DashboardSerializer: serialized dashboard must be an object.');
    }

    if (payload.type !== 'inteliora.dashboard') {
      throw new Error('DashboardSerializer: unsupported serialized dashboard type.');
    }
  }

  static #handleError(operation, error, options = {}) {
    if (options.throwOnError) {
      throw error;
    }

    return {
      status: 'error',
      operation,
      message: error.message,
      timestamp: new Date().toISOString(),
    };
  }

  static #createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export default DashboardSerializer;