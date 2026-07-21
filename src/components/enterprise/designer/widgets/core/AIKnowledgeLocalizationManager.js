'use strict';

/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeLocalizationManager
 *
 * Centralized Enterprise manager for Knowledge Localization Metadata.
 *
 * Scope:
 * - Manages localization metadata only.
 * - Does not translate content.
 * - Does not apply localization to runtime components.
 * - Does not modify operational configuration.
 * - Does not perform AI, retrieval, RAG, embeddings, LLM calls, or provider calls.
 */

class AIKnowledgeLocalizationManager {
  constructor(dependencies = {}) {
    this.eventBus = dependencies.eventBus || null;
    this.logger = dependencies.logger || console;
    this.clock = dependencies.clock || (() => new Date());
    this.idGenerator =
      dependencies.idGenerator ||
      (() => `loc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

    this.registry = new Map();
    this.indexes = {
      tenant: new Map(),
      workspace: new Map(),
      locale: new Map(),
      language: new Map(),
      region: new Map(),
      country: new Map(),
      namespace: new Map(),
      category: new Map(),
      status: new Map(),
      version: new Map()
    };

    this.history = new Map();
    this.metrics = {
      created: 0,
      updated: 0,
      deleted: 0,
      archived: 0,
      validationFailures: 0,
      queries: 0
    };

    this.allowedDirections = new Set(['LTR', 'RTL', 'AUTO']);
    this.allowedStatuses = new Set([
      'draft',
      'active',
      'deprecated',
      'archived',
      'locked',
      'under_review',
      'approved',
      'rejected'
    ]);
  }

  createLocalizationMetadata(payload, context = {}) {
    const now = this.clock().toISOString();
    const metadata = this.normalizeMetadata(payload, context, now);

    this.assertValid(metadata);

    if (this.registry.has(metadata.id)) {
      throw new Error(`Localization metadata already exists: ${metadata.id}`);
    }

    this.registry.set(metadata.id, this.freeze(metadata));
    this.addToIndexes(metadata);
    this.appendHistory(metadata.id, 'created', metadata, context);

    this.metrics.created += 1;
    this.emit('aiKnowledge.localization.created', metadata, context);

    return metadata;
  }

  updateLocalizationMetadata(id, patch, context = {}) {
    const current = this.getRequired(id);
    const now = this.clock().toISOString();

    const updated = {
      ...current,
      ...patch,
      id: current.id,
      revision: current.revision + 1,
      updatedAt: now,
      updatedBy: context.actor || patch.updatedBy || current.updatedBy,
      version: patch.version || current.version
    };

    updated.lifecycle = {
      ...current.lifecycle,
      ...(patch.lifecycle || {}),
      updatedAt: now
    };

    this.assertValid(updated);
    this.removeFromIndexes(current);
    this.registry.set(id, this.freeze(updated));
    this.addToIndexes(updated);
    this.appendHistory(id, 'updated', updated, context);

    this.metrics.updated += 1;
    this.emit('aiKnowledge.localization.updated', updated, context);

    return updated;
  }

  archiveLocalizationMetadata(id, context = {}) {
    const archived = this.updateLocalizationMetadata(
      id,
      {
        status: 'archived',
        lifecycle: {
          archivedAt: this.clock().toISOString(),
          archivedBy: context.actor || 'system'
        }
      },
      context
    );

    this.metrics.archived += 1;
    this.emit('aiKnowledge.localization.archived', archived, context);

    return archived;
  }

  deleteLocalizationMetadata(id, context = {}) {
    const current = this.getRequired(id);

    this.registry.delete(id);
    this.removeFromIndexes(current);
    this.appendHistory(id, 'deleted', current, context);

    this.metrics.deleted += 1;
    this.emit('aiKnowledge.localization.deleted', current, context);

    return true;
  }

  getLocalizationMetadata(id) {
    return this.registry.get(id) || null;
  }

  listLocalizationMetadata(filters = {}) {
    this.metrics.queries += 1;

    return Array.from(this.registry.values()).filter((item) =>
      this.matchesFilters(item, filters)
    );
  }

  searchLocalizationMetadata(query = {}) {
    this.metrics.queries += 1;

    const text = String(query.text || '').toLowerCase();
    const filters = query.filters || {};

    return this.listLocalizationMetadata(filters).filter((item) => {
      if (!text) return true;

      const searchable = [
        item.name,
        item.description,
        item.locale,
        item.language,
        item.region,
        item.country,
        item.namespace,
        item.category,
        item.classification,
        ...(item.keys || []),
        ...(item.tags || [])
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(text);
    });
  }

  getLocalizationHistory(id) {
    return this.history.get(id) || [];
  }

  getLocalizationInventory() {
    return {
      total: this.registry.size,
      byTenant: this.mapToObjectCount(this.indexes.tenant),
      byWorkspace: this.mapToObjectCount(this.indexes.workspace),
      byLocale: this.mapToObjectCount(this.indexes.locale),
      byLanguage: this.mapToObjectCount(this.indexes.language),
      byRegion: this.mapToObjectCount(this.indexes.region),
      byCountry: this.mapToObjectCount(this.indexes.country),
      byNamespace: this.mapToObjectCount(this.indexes.namespace),
      byCategory: this.mapToObjectCount(this.indexes.category),
      byStatus: this.mapToObjectCount(this.indexes.status),
      byVersion: this.mapToObjectCount(this.indexes.version)
    };
  }

  getMetrics() {
    return {
      ...this.metrics,
      totalRegistered: this.registry.size
    };
  }

  exportSnapshot() {
    return {
      exportedAt: this.clock().toISOString(),
      type: 'AIKnowledgeLocalizationMetadataSnapshot',
      version: '1.0.0',
      items: Array.from(this.registry.values()),
      inventory: this.getLocalizationInventory(),
      metrics: this.getMetrics()
    };
  }

  importSnapshot(snapshot, context = {}) {
    if (!snapshot || !Array.isArray(snapshot.items)) {
      throw new Error('Invalid localization metadata snapshot.');
    }

    const imported = [];

    for (const item of snapshot.items) {
      const normalized = this.normalizeMetadata(item, context, this.clock().toISOString());
      this.assertValid(normalized);

      if (this.registry.has(normalized.id)) {
        this.updateLocalizationMetadata(normalized.id, normalized, context);
      } else {
        this.createLocalizationMetadata(normalized, context);
      }

      imported.push(normalized.id);
    }

    this.emit(
      'aiKnowledge.localization.snapshotImported',
      { count: imported.length, ids: imported },
      context
    );

    return {
      imported: imported.length,
      ids: imported
    };
  }

  validateLocalizationMetadata(payload) {
    try {
      const normalized = this.normalizeMetadata(payload, {}, this.clock().toISOString());
      this.assertValid(normalized);

      return {
        valid: true,
        errors: []
      };
    } catch (error) {
      this.metrics.validationFailures += 1;

      return {
        valid: false,
        errors: [error.message]
      };
    }
  }

  normalizeMetadata(payload = {}, context = {}, now) {
    const locale = payload.locale || 'en-US';
    const language = payload.language || locale.split('-')[0] || 'en';

    return {
      id: payload.id || this.idGenerator(),
      name: payload.name || `Localization Metadata ${locale}`,
      description: payload.description || '',
      type: 'knowledge-localization-metadata',

      tenantId: payload.tenantId || context.tenantId || 'default',
      workspaceId: payload.workspaceId || context.workspaceId || 'default',
      environment: payload.environment || context.environment || 'enterprise',

      locale,
      language,
      region: payload.region || null,
      country: payload.country || null,
      culture: payload.culture || null,
      timezone: payload.timezone || null,
      currency: payload.currency || null,

      namespace: payload.namespace || 'knowledge',
      category: payload.category || 'general',
      classification: payload.classification || 'standard',
      taxonomy: payload.taxonomy || {},
      domain: payload.domain || 'ai-knowledge-layer',

      direction: payload.direction || 'AUTO',
      encoding: payload.encoding || 'UTF-8',
      unicode: payload.unicode || {
        normalization: 'NFC',
        supported: true
      },
      characterSet: payload.characterSet || 'Unicode',

      formats: {
        date: payload.formats?.date || null,
        time: payload.formats?.time || null,
        dateTime: payload.formats?.dateTime || null,
        number: payload.formats?.number || null,
        currency: payload.formats?.currency || null,
        measurementUnits: payload.formats?.measurementUnits || null,
        calendar: payload.formats?.calendar || null,
        pluralization: payload.formats?.pluralization || null
      },

      translationMetadata: payload.translationMetadata || {},
      labels: payload.labels || {},
      displayNames: payload.displayNames || {},
      terminology: payload.terminology || {},
      dictionaries: payload.dictionaries || {},
      glossaries: payload.glossaries || {},
      resourceBundles: payload.resourceBundles || {},

      i18n: payload.i18n || {},
      l10n: payload.l10n || {},

      fallback: payload.fallback || {
        enabled: true,
        locales: [],
        strategy: 'metadata-only'
      },

      profile: payload.profile || null,
      template: payload.template || null,
      preset: payload.preset || null,
      defaults: payload.defaults || {},
      parameters: payload.parameters || {},
      variables: payload.variables || {},
      properties: payload.properties || {},
      sections: payload.sections || [],
      groups: payload.groups || [],
      keys: payload.keys || [],
      values: payload.values || {},

      constraints: payload.constraints || {},
      visibility: payload.visibility || 'internal',
      overrides: payload.overrides || {},
      inheritance: payload.inheritance || {},
      layering: payload.layering || {},

      ownership: payload.ownership || {
        owner: context.actor || 'system',
        team: null
      },
      assignment: payload.assignment || {},
      approval: payload.approval || {},
      review: payload.review || {},

      governance: payload.governance || {},
      compliance: payload.compliance || {},
      security: payload.security || {},
      privacy: payload.privacy || {},
      audit: payload.audit || {},
      monitoring: payload.monitoring || {},

      dependencies: payload.dependencies || [],
      relationships: payload.relationships || [],
      compatibility: payload.compatibility || {},
      integrity: payload.integrity || {},
      consistency: payload.consistency || {},
      validation: payload.validation || {},

      status: payload.status || 'draft',
      version: payload.version || '1.0.0',
      revision: Number.isInteger(payload.revision) ? payload.revision : 1,

      tags: payload.tags || [],

      lifecycle: {
        createdAt: payload.lifecycle?.createdAt || payload.createdAt || now,
        updatedAt: payload.lifecycle?.updatedAt || payload.updatedAt || now,
        archivedAt: payload.lifecycle?.archivedAt || null,
        deprecatedAt: payload.lifecycle?.deprecatedAt || null
      },

      createdAt: payload.createdAt || now,
      updatedAt: payload.updatedAt || now,
      createdBy: payload.createdBy || context.actor || 'system',
      updatedBy: payload.updatedBy || context.actor || 'system'
    };
  }

  assertValid(metadata) {
    if (!metadata || typeof metadata !== 'object') {
      throw new Error('Localization metadata must be an object.');
    }

    const required = [
      'id',
      'name',
      'tenantId',
      'workspaceId',
      'locale',
      'language',
      'namespace',
      'category',
      'status',
      'version'
    ];

    for (const field of required) {
      if (!metadata[field]) {
        throw new Error(`Missing required localization metadata field: ${field}`);
      }
    }

    if (!this.allowedStatuses.has(metadata.status)) {
      throw new Error(`Invalid localization metadata status: ${metadata.status}`);
    }

    if (!this.allowedDirections.has(metadata.direction)) {
      throw new Error(`Invalid text direction metadata: ${metadata.direction}`);
    }

    if (!/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(metadata.locale)) {
      throw new Error(`Invalid locale metadata format: ${metadata.locale}`);
    }

    if (!/^[a-zA-Z]{2,3}$/.test(metadata.language)) {
      throw new Error(`Invalid language metadata format: ${metadata.language}`);
    }

    return true;
  }

  getRequired(id) {
    const item = this.registry.get(id);

    if (!item) {
      throw new Error(`Localization metadata not found: ${id}`);
    }

    return item;
  }

  matchesFilters(item, filters) {
    return Object.entries(filters).every(([key, value]) => {
      if (value === undefined || value === null) return true;
      if (Array.isArray(value)) return value.includes(item[key]);
      return item[key] === value;
    });
  }

  addToIndexes(item) {
    this.index('tenant', item.tenantId, item.id);
    this.index('workspace', item.workspaceId, item.id);
    this.index('locale', item.locale, item.id);
    this.index('language', item.language, item.id);
    this.index('region', item.region, item.id);
    this.index('country', item.country, item.id);
    this.index('namespace', item.namespace, item.id);
    this.index('category', item.category, item.id);
    this.index('status', item.status, item.id);
    this.index('version', item.version, item.id);
  }

  removeFromIndexes(item) {
    this.unindex('tenant', item.tenantId, item.id);
    this.unindex('workspace', item.workspaceId, item.id);
    this.unindex('locale', item.locale, item.id);
    this.unindex('language', item.language, item.id);
    this.unindex('region', item.region, item.id);
    this.unindex('country', item.country, item.id);
    this.unindex('namespace', item.namespace, item.id);
    this.unindex('category', item.category, item.id);
    this.unindex('status', item.status, item.id);
    this.unindex('version', item.version, item.id);
  }

  index(indexName, key, id) {
    if (!key) return;

    if (!this.indexes[indexName].has(key)) {
      this.indexes[indexName].set(key, new Set());
    }

    this.indexes[indexName].get(key).add(id);
  }

  unindex(indexName, key, id) {
    if (!key || !this.indexes[indexName].has(key)) return;

    const bucket = this.indexes[indexName].get(key);
    bucket.delete(id);

    if (bucket.size === 0) {
      this.indexes[indexName].delete(key);
    }
  }

  appendHistory(id, action, snapshot, context) {
    if (!this.history.has(id)) {
      this.history.set(id, []);
    }

    this.history.get(id).push(
      this.freeze({
        action,
        timestamp: this.clock().toISOString(),
        actor: context.actor || 'system',
        tenantId: context.tenantId || snapshot.tenantId || 'default',
        workspaceId: context.workspaceId || snapshot.workspaceId || 'default',
        revision: snapshot.revision,
        status: snapshot.status,
        version: snapshot.version
      })
    );
  }

  emit(eventName, payload, context) {
    if (this.eventBus && typeof this.eventBus.emit === 'function') {
      this.eventBus.emit(eventName, {
        payload,
        context,
        emittedAt: this.clock().toISOString()
      });
    }
  }

  mapToObjectCount(map) {
    const output = {};

    for (const [key, set] of map.entries()) {
      output[key] = set.size;
    }

    return output;
  }

  freeze(value) {
    return Object.freeze(
      JSON.parse(
        JSON.stringify(value)
      )
    );
  }
}

module.exports = AIKnowledgeLocalizationManager;