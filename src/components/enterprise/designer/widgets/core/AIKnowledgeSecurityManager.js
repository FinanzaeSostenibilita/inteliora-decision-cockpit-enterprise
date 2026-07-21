/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeSecurityManager.js
 *
 * Enterprise Security Manager for the Knowledge Layer.
 *
 * Scope:
 * - Security registry
 * - Security metadata
 * - Authentication / authorization metadata
 * - Access-control metadata
 * - Tenant isolation metadata
 * - Encryption / cryptographic metadata
 * - Trust / certificate / secrets metadata
 * - Security lifecycle, validation, versioning, audit, events
 *
 * This manager does NOT perform AI inference, retrieval, embedding, RAG,
 * provider execution, vector operations, prompt handling or business logic.
 */

class AIKnowledgeSecurityManager {
  constructor(dependencies = {}) {
    this.registry = new Map();
    this.snapshots = new Map();
    this.auditTrail = [];
    this.eventLog = [];
    this.versionIndex = new Map();

    this.config = Object.freeze({
      managerName: 'AIKnowledgeSecurityManager',
      layer: 'AI_KNOWLEDGE_LAYER',
      domain: 'KNOWLEDGE_SECURITY',
      version: '1.0.0',
      strictValidation: true,
      multiTenant: true,
      observable: true,
      serializable: true,
      ...dependencies.config
    });

    this.clock = dependencies.clock || (() => new Date().toISOString());
    this.idGenerator =
      dependencies.idGenerator ||
      (() =>
        `ks_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 10)}`);

    this.subscribers = new Map();

    Object.freeze(this.config);
  }

  registerSecurityDefinition(definition = {}, context = {}) {
    const normalized = this.#normalizeDefinition(definition, context);
    this.#validateDefinition(normalized);

    if (this.registry.has(normalized.id)) {
      throw new Error(`Security definition already exists: ${normalized.id}`);
    }

    this.registry.set(normalized.id, normalized);
    this.#indexVersion(normalized);
    this.#audit('SECURITY_REGISTERED', normalized.id, context);
    this.#emit('security.registered', normalized);

    return structuredClone(normalized);
  }

  updateSecurityDefinition(id, patch = {}, context = {}) {
    const current = this.#getRequired(id);

    const updated = this.#normalizeDefinition(
      {
        ...current,
        ...patch,
        id,
        version: this.#nextVersion(current.version),
        lifecycle: {
          ...current.lifecycle,
          ...(patch.lifecycle || {}),
          updatedAt: this.clock(),
          updatedBy: context.actor || 'system'
        }
      },
      context
    );

    this.#validateDefinition(updated);

    this.registry.set(id, updated);
    this.#indexVersion(updated);
    this.#audit('SECURITY_UPDATED', id, context);
    this.#emit('security.updated', updated);

    return structuredClone(updated);
  }

  classifySecurity(id, classification = {}, context = {}) {
    const current = this.#getRequired(id);

    return this.updateSecurityDefinition(
      id,
      {
        classification: {
          ...current.classification,
          ...classification
        }
      },
      context
    );
  }

  defineAccessControl(id, accessControl = {}, context = {}) {
    const current = this.#getRequired(id);

    return this.updateSecurityDefinition(
      id,
      {
        accessControl: {
          ...current.accessControl,
          ...accessControl
        }
      },
      context
    );
  }

  defineTenantIsolation(id, tenantIsolation = {}, context = {}) {
    const current = this.#getRequired(id);

    return this.updateSecurityDefinition(
      id,
      {
        tenantIsolation: {
          ...current.tenantIsolation,
          ...tenantIsolation
        }
      },
      context
    );
  }

  defineCryptography(id, cryptography = {}, context = {}) {
    const current = this.#getRequired(id);

    return this.updateSecurityDefinition(
      id,
      {
        cryptography: {
          ...current.cryptography,
          ...cryptography
        }
      },
      context
    );
  }

  defineTrustMetadata(id, trust = {}, context = {}) {
    const current = this.#getRequired(id);

    return this.updateSecurityDefinition(
      id,
      {
        trust: {
          ...current.trust,
          ...trust
        }
      },
      context
    );
  }

  validateSecurityDefinition(id, context = {}) {
    const definition = this.#getRequired(id);
    const result = this.#buildValidationResult(definition);

    this.#audit('SECURITY_VALIDATED', id, context, result);
    this.#emit('security.validated', { id, result });

    return result;
  }

  changeLifecycle(id, status, context = {}) {
    const allowed = [
      'draft',
      'active',
      'suspended',
      'deprecated',
      'archived',
      'revoked'
    ];

    if (!allowed.includes(status)) {
      throw new Error(`Unsupported security lifecycle status: ${status}`);
    }

    const current = this.#getRequired(id);

    return this.updateSecurityDefinition(
      id,
      {
        lifecycle: {
          ...current.lifecycle,
          status,
          updatedAt: this.clock(),
          updatedBy: context.actor || 'system'
        }
      },
      context
    );
  }

  getSecurityDefinition(id) {
    return structuredClone(this.#getRequired(id));
  }

  hasSecurityDefinition(id) {
    return this.registry.has(id);
  }

  removeSecurityDefinition(id, context = {}) {
    const current = this.#getRequired(id);

    this.registry.delete(id);
    this.#audit('SECURITY_REMOVED', id, context);
    this.#emit('security.removed', current);

    return structuredClone(current);
  }

  searchSecurityDefinitions(criteria = {}) {
    const entries = Array.from(this.registry.values());

    return entries
      .filter((item) => this.#matchesCriteria(item, criteria))
      .map((item) => structuredClone(item));
  }

  querySecurityDefinitions(predicate) {
    if (typeof predicate !== 'function') {
      throw new Error('Security query predicate must be a function');
    }

    return Array.from(this.registry.values())
      .filter(predicate)
      .map((item) => structuredClone(item));
  }

  listSecurityDomains() {
    return [...new Set(Array.from(this.registry.values()).map((x) => x.domain))];
  }

  listSecurityCategories() {
    return [
      ...new Set(Array.from(this.registry.values()).flatMap((x) => x.categories))
    ];
  }

  createSnapshot(label = 'default', context = {}) {
    const snapshot = {
      id: this.idGenerator(),
      label,
      createdAt: this.clock(),
      createdBy: context.actor || 'system',
      registry: Array.from(this.registry.entries()),
      auditTrail: structuredClone(this.auditTrail),
      eventLog: structuredClone(this.eventLog)
    };

    this.snapshots.set(snapshot.id, snapshot);
    this.#audit('SECURITY_SNAPSHOT_CREATED', snapshot.id, context);
    this.#emit('security.snapshot.created', snapshot);

    return structuredClone(snapshot);
  }

  restoreSnapshot(snapshotId, context = {}) {
    const snapshot = this.snapshots.get(snapshotId);

    if (!snapshot) {
      throw new Error(`Security snapshot not found: ${snapshotId}`);
    }

    this.registry = new Map(snapshot.registry);
    this.auditTrail = structuredClone(snapshot.auditTrail);
    this.eventLog = structuredClone(snapshot.eventLog);
    this.versionIndex = new Map();

    for (const definition of this.registry.values()) {
      this.#indexVersion(definition);
    }

    this.#audit('SECURITY_SNAPSHOT_RESTORED', snapshotId, context);
    this.#emit('security.snapshot.restored', snapshot);

    return true;
  }

  exportSecurityRegistry() {
    return {
      metadata: {
        manager: this.config.managerName,
        layer: this.config.layer,
        exportedAt: this.clock(),
        version: this.config.version
      },
      definitions: Array.from(this.registry.values()).map((item) =>
        structuredClone(item)
      ),
      auditTrail: structuredClone(this.auditTrail),
      eventLog: structuredClone(this.eventLog)
    };
  }

  importSecurityRegistry(payload = {}, context = {}) {
    if (!Array.isArray(payload.definitions)) {
      throw new Error('Invalid security import payload: definitions missing');
    }

    for (const definition of payload.definitions) {
      const normalized = this.#normalizeDefinition(definition, context);
      this.#validateDefinition(normalized);
      this.registry.set(normalized.id, normalized);
      this.#indexVersion(normalized);
    }

    this.#audit('SECURITY_IMPORTED', 'registry', context, {
      count: payload.definitions.length
    });

    this.#emit('security.imported', {
      count: payload.definitions.length,
      importedAt: this.clock()
    });

    return {
      imported: payload.definitions.length,
      total: this.registry.size
    };
  }

  serialize() {
    return JSON.stringify(this.exportSecurityRegistry());
  }

  static deserialize(serialized, dependencies = {}) {
    const manager = new AIKnowledgeSecurityManager(dependencies);
    const payload =
      typeof serialized === 'string' ? JSON.parse(serialized) : serialized;

    manager.importSecurityRegistry(payload, {
      actor: 'deserializer',
      source: 'AIKnowledgeSecurityManager.deserialize'
    });

    return manager;
  }

  getStatistics() {
    const definitions = Array.from(this.registry.values());

    return {
      totalDefinitions: definitions.length,
      byDomain: this.#groupCount(definitions, 'domain'),
      byLevel: this.#groupCount(definitions, 'level'),
      byStatus: definitions.reduce((acc, item) => {
        const status = item.lifecycle.status;
        acc[status] = (acc[status] || 0) + 1;
        return acc;
      }, {}),
      auditEvents: this.auditTrail.length,
      securityEvents: this.eventLog.length,
      snapshots: this.snapshots.size,
      generatedAt: this.clock()
    };
  }

  getAuditTrail() {
    return structuredClone(this.auditTrail);
  }

  getSecurityEvents() {
    return structuredClone(this.eventLog);
  }

  subscribe(eventName, handler) {
    if (typeof handler !== 'function') {
      throw new Error('Security event subscriber must be a function');
    }

    if (!this.subscribers.has(eventName)) {
      this.subscribers.set(eventName, new Set());
    }

    this.subscribers.get(eventName).add(handler);

    return () => {
      this.subscribers.get(eventName)?.delete(handler);
    };
  }

  #normalizeDefinition(definition, context) {
    const now = this.clock();

    return {
      id: definition.id || this.idGenerator(),
      name: definition.name || 'Knowledge Security Definition',
      description: definition.description || '',
      domain: definition.domain || 'knowledge',
      categories: Array.isArray(definition.categories)
        ? definition.categories
        : [],
      level: definition.level || 'standard',
      scope: {
        tenantId: context.tenantId || definition.scope?.tenantId || 'global',
        environment:
          context.environment || definition.scope?.environment || 'enterprise',
        executionContext:
          context.executionContext || definition.scope?.executionContext || null,
        decisionContext:
          context.decisionContext || definition.scope?.decisionContext || null,
        knowledgeContext:
          context.knowledgeContext || definition.scope?.knowledgeContext || null,
        ...definition.scope
      },
      policies: Array.isArray(definition.policies) ? definition.policies : [],
      rules: Array.isArray(definition.rules) ? definition.rules : [],
      metadata: {
        ...definition.metadata
      },
      classification: {
        confidentiality:
          definition.classification?.confidentiality || 'internal',
        integrity: definition.classification?.integrity || 'controlled',
        availability: definition.classification?.availability || 'standard',
        privacy: definition.classification?.privacy || 'managed',
        taxonomy: definition.classification?.taxonomy || [],
        ...definition.classification
      },
      identity: {
        authentication: definition.identity?.authentication || {},
        authorization: definition.identity?.authorization || {},
        roles: definition.identity?.roles || [],
        permissions: definition.identity?.permissions || [],
        principals: definition.identity?.principals || [],
        ...definition.identity
      },
      accessControl: {
        model: definition.accessControl?.model || 'RBAC',
        allow: definition.accessControl?.allow || [],
        deny: definition.accessControl?.deny || [],
        conditions: definition.accessControl?.conditions || [],
        exceptions: definition.accessControl?.exceptions || [],
        ...definition.accessControl
      },
      tenantIsolation: {
        enabled: definition.tenantIsolation?.enabled ?? true,
        strategy: definition.tenantIsolation?.strategy || 'logical',
        boundaryKeys: definition.tenantIsolation?.boundaryKeys || ['tenantId'],
        metadata: definition.tenantIsolation?.metadata || {},
        ...definition.tenantIsolation
      },
      cryptography: {
        encryption: definition.cryptography?.encryption || {},
        keyManagement: definition.cryptography?.keyManagement || {},
        secrets: definition.cryptography?.secrets || {},
        certificates: definition.cryptography?.certificates || {},
        secureChannels: definition.cryptography?.secureChannels || {},
        ...definition.cryptography
      },
      trust: {
        trustLevel: definition.trust?.trustLevel || 'managed',
        anchors: definition.trust?.anchors || [],
        certificates: definition.trust?.certificates || [],
        attestations: definition.trust?.attestations || [],
        ...definition.trust
      },
      dataProtection: {
        privacy: definition.dataProtection?.privacy || {},
        controls: definition.dataProtection?.controls || [],
        retention: definition.dataProtection?.retention || {},
        masking: definition.dataProtection?.masking || {},
        ...definition.dataProtection
      },
      monitoring: {
        enabled: definition.monitoring?.enabled ?? true,
        controls: definition.monitoring?.controls || [],
        incidentMetadata: definition.monitoring?.incidentMetadata || {},
        auditHooks: definition.monitoring?.auditHooks || [],
        governanceHooks: definition.monitoring?.governanceHooks || [],
        complianceHooks: definition.monitoring?.complianceHooks || [],
        ...definition.monitoring
      },
      lifecycle: {
        status: definition.lifecycle?.status || 'draft',
        createdAt: definition.lifecycle?.createdAt || now,
        createdBy:
          definition.lifecycle?.createdBy || context.actor || 'system',
        updatedAt: now,
        updatedBy: context.actor || definition.lifecycle?.updatedBy || 'system',
        ...definition.lifecycle
      },
      version: definition.version || '1.0.0'
    };
  }

  #validateDefinition(definition) {
    const errors = [];

    if (!definition.id) errors.push('id is required');
    if (!definition.name) errors.push('name is required');
    if (!definition.domain) errors.push('domain is required');
    if (!definition.level) errors.push('level is required');
    if (!definition.scope?.tenantId) errors.push('scope.tenantId is required');
    if (!definition.lifecycle?.status)
      errors.push('lifecycle.status is required');

    if (!Array.isArray(definition.policies)) {
      errors.push('policies must be an array');
    }

    if (!Array.isArray(definition.rules)) {
      errors.push('rules must be an array');
    }

    if (!Array.isArray(definition.categories)) {
      errors.push('categories must be an array');
    }

    if (errors.length > 0 && this.config.strictValidation) {
      throw new Error(`Invalid security definition: ${errors.join('; ')}`);
    }

    return errors;
  }

  #buildValidationResult(definition) {
    const errors = this.#validateDefinitionNonThrowing(definition);

    return {
      id: definition.id,
      valid: errors.length === 0,
      errors,
      checkedAt: this.clock()
    };
  }

  #validateDefinitionNonThrowing(definition) {
    try {
      const originalStrict = this.config.strictValidation;
      const errors = [];

      if (!definition.id) errors.push('id is required');
      if (!definition.name) errors.push('name is required');
      if (!definition.domain) errors.push('domain is required');
      if (!definition.scope?.tenantId) errors.push('scope.tenantId is required');

      return errors;
    } catch (error) {
      return [error.message];
    }
  }

  #getRequired(id) {
    const definition = this.registry.get(id);

    if (!definition) {
      throw new Error(`Security definition not found: ${id}`);
    }

    return definition;
  }

  #matchesCriteria(item, criteria) {
    if (criteria.id && item.id !== criteria.id) return false;
    if (criteria.domain && item.domain !== criteria.domain) return false;
    if (criteria.level && item.level !== criteria.level) return false;
    if (criteria.status && item.lifecycle.status !== criteria.status)
      return false;
    if (criteria.tenantId && item.scope.tenantId !== criteria.tenantId)
      return false;
    if (
      criteria.category &&
      !item.categories.includes(criteria.category)
    )
      return false;

    return true;
  }

  #nextVersion(version) {
    const parts = String(version || '1.0.0')
      .split('.')
      .map((part) => Number.parseInt(part, 10));

    const major = Number.isFinite(parts[0]) ? parts[0] : 1;
    const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
    const patch = Number.isFinite(parts[2]) ? parts[2] + 1 : 1;

    return `${major}.${minor}.${patch}`;
  }

  #indexVersion(definition) {
    if (!this.versionIndex.has(definition.id)) {
      this.versionIndex.set(definition.id, []);
    }

    this.versionIndex.get(definition.id).push({
      version: definition.version,
      indexedAt: this.clock()
    });
  }

  #audit(action, targetId, context = {}, details = {}) {
    const record = {
      id: this.idGenerator(),
      action,
      targetId,
      actor: context.actor || 'system',
      tenantId: context.tenantId || 'global',
      timestamp: this.clock(),
      details
    };

    this.auditTrail.push(record);
    return record;
  }

  #emit(eventName, payload) {
    const event = {
      id: this.idGenerator(),
      eventName,
      payload: structuredClone(payload),
      timestamp: this.clock()
    };

    this.eventLog.push(event);

    const handlers = this.subscribers.get(eventName);
    if (handlers) {
      for (const handler of handlers) {
        handler(structuredClone(event));
      }
    }
  }

  #groupCount(items, property) {
    return items.reduce((acc, item) => {
      const key = item[property] || 'undefined';
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});
  }
}

export default AIKnowledgeSecurityManager;