/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * src/components/enterprise/ai/core/AIKnowledgeDecisionKnowledgePermissionManager.js
 *
 * Scope:
 * Technical infrastructure permission management for Knowledge Base access references.
 *
 * This component is strictly infrastructure-only.
 * It does not modify access, retrieval, query, index, catalog, base, lesson, review,
 * resolution, known error, problem, incident, alert, notification, delivery,
 * distribution, publication, or decision support records.
 */

export class AIKnowledgeDecisionKnowledgePermissionManager {
  constructor({
    permissionRegistry,
    metadataRegistry,
    configurationProvider,
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    logger,
    clock,
    idGenerator,
    tenantProvider,
    versionProvider
  }) {
    this.permissionRegistry = permissionRegistry;
    this.metadataRegistry = metadataRegistry;
    this.configurationProvider = configurationProvider;
    this.eventBus = eventBus;
    this.auditHook = auditHook;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.logger = logger;
    this.clock = clock;
    this.idGenerator = idGenerator;
    this.tenantProvider = tenantProvider;
    this.versionProvider = versionProvider;

    Object.freeze(this);
  }

  createPermissionRecord({
    permissionContext,
    permissionProfile,
    permissionPolicy,
    permissionClassification,
    permissionSchema,
    permissionParameters,
    permissionScope,
    permissionNamespace,
    references,
    ownership,
    authorizationMetadata
  }) {
    this.#assertContext(permissionContext);
    this.#assertReferences(references);

    const tenantId = this.tenantProvider.getTenantId();
    const now = this.clock.now();

    const record = Object.freeze({
      id: this.idGenerator.generate('knowledge-permission'),
      tenantId,
      type: 'KNOWLEDGE_PERMISSION_RECORD',
      state: 'CREATED',
      context: Object.freeze({ ...permissionContext }),
      profile: Object.freeze({ ...permissionProfile }),
      policy: Object.freeze({ ...permissionPolicy }),
      classification: Object.freeze({ ...permissionClassification }),
      schema: Object.freeze({ ...permissionSchema }),
      parameters: Object.freeze({ ...permissionParameters }),
      scope: Object.freeze({ ...permissionScope }),
      namespace: Object.freeze({ ...permissionNamespace }),
      references: Object.freeze({ ...references }),
      ownership: Object.freeze({ ...ownership }),
      authorizationMetadata: Object.freeze({ ...authorizationMetadata }),
      metadata: Object.freeze({
        createdAt: now,
        updatedAt: now,
        createdBy: ownership?.technicalOwner || 'system',
        immutable: true,
        infrastructureOnly: true,
        sourceComponent: 'AIKnowledgeDecisionKnowledgeAccessManager',
        managedBy: 'AIKnowledgeDecisionKnowledgePermissionManager'
      }),
      lifecycle: Object.freeze({
        createdAt: now,
        validatedAt: null,
        approvedAt: null,
        authorizedAt: null,
        revokedAt: null
      }),
      version: Object.freeze({
        version: this.versionProvider.current(),
        previousVersion: null,
        schemaVersion: permissionSchema?.version || '1.0.0'
      }),
      history: Object.freeze([
        Object.freeze({
          event: 'PERMISSION_RECORD_CREATED',
          timestamp: now,
          actor: ownership?.technicalOwner || 'system'
        })
      ]),
      metrics: Object.freeze({
        validationCount: 0,
        approvalCount: 0,
        authorizationCount: 0,
        revocationCount: 0
      })
    });

    this.permissionRegistry.register(record);
    this.#emit('knowledge.permission.created', record);
    this.#audit('create', record);

    return record;
  }

  validatePermission(permissionId) {
    const record = this.#get(permissionId);
    this.#ensureState(record, ['CREATED']);

    this.securityHook?.validatePermissionRecord?.(record);
    this.privacyHook?.validatePermissionRecord?.(record);
    this.complianceHook?.validatePermissionRecord?.(record);
    this.governanceHook?.validatePermissionRecord?.(record);

    return this.#transition(record, 'VALIDATED', 'PERMISSION_RECORD_VALIDATED', {
      validationCount: record.metrics.validationCount + 1,
      approved: false
    });
  }

  approvePermission(permissionId, approvalMetadata = {}) {
    const record = this.#get(permissionId);
    this.#ensureState(record, ['VALIDATED']);

    const updated = this.#transition(record, 'APPROVED', 'PERMISSION_RECORD_APPROVED', {
      approvalCount: record.metrics.approvalCount + 1,
      approvalMetadata: Object.freeze({ ...approvalMetadata })
    });

    this.governanceHook?.approvePermissionRecord?.(updated);
    this.complianceHook?.approvePermissionRecord?.(updated);

    return updated;
  }

  authorizePermission(permissionId, authorizationMetadata = {}) {
    const record = this.#get(permissionId);
    this.#ensureState(record, ['APPROVED']);

    const updated = this.#transition(record, 'AUTHORIZED', 'PERMISSION_RECORD_AUTHORIZED', {
      authorizationCount: record.metrics.authorizationCount + 1,
      authorizationMetadata: Object.freeze({
        ...record.authorizationMetadata,
        ...authorizationMetadata
      })
    });

    this.securityHook?.authorizePermissionRecord?.(updated);
    this.#emit('knowledge.permission.authorized', updated);
    this.#audit('authorize', updated);

    return updated;
  }

  revokePermission(permissionId, revocationMetadata = {}) {
    const record = this.#get(permissionId);
    this.#ensureState(record, ['AUTHORIZED', 'APPROVED', 'VALIDATED']);

    const updated = this.#transition(record, 'REVOKED', 'PERMISSION_RECORD_REVOKED', {
      revocationCount: record.metrics.revocationCount + 1,
      revocationMetadata: Object.freeze({ ...revocationMetadata })
    });

    this.securityHook?.revokePermissionRecord?.(updated);
    this.#emit('knowledge.permission.revoked', updated);
    this.#audit('revoke', updated);

    return updated;
  }

  getPermission(permissionId) {
    return this.#get(permissionId);
  }

  listPermissionsByAccessReference(accessRecordId) {
    return this.permissionRegistry.findByReference('knowledgeAccessRecordId', accessRecordId);
  }

  listPermissionsByScope(scopeKey) {
    return this.permissionRegistry.findByScope(scopeKey);
  }

  listPermissionsByNamespace(namespaceKey) {
    return this.permissionRegistry.findByNamespace(namespaceKey);
  }

  serializePermission(permissionId) {
    return JSON.stringify(this.#get(permissionId));
  }

  #transition(record, nextState, historyEvent, metricPatch = {}) {
    const now = this.clock.now();

    const updated = Object.freeze({
      ...record,
      state: nextState,
      metadata: Object.freeze({
        ...record.metadata,
        updatedAt: now
      }),
      lifecycle: Object.freeze({
        ...record.lifecycle,
        validatedAt: nextState === 'VALIDATED' ? now : record.lifecycle.validatedAt,
        approvedAt: nextState === 'APPROVED' ? now : record.lifecycle.approvedAt,
        authorizedAt: nextState === 'AUTHORIZED' ? now : record.lifecycle.authorizedAt,
        revokedAt: nextState === 'REVOKED' ? now : record.lifecycle.revokedAt
      }),
      version: Object.freeze({
        version: this.versionProvider.next(record.version.version),
        previousVersion: record.version.version,
        schemaVersion: record.version.schemaVersion
      }),
      history: Object.freeze([
        ...record.history,
        Object.freeze({
          event: historyEvent,
          timestamp: now,
          actor: record.ownership?.technicalOwner || 'system'
        })
      ]),
      metrics: Object.freeze({
        ...record.metrics,
        ...metricPatch
      })
    });

    this.permissionRegistry.replace(record.id, updated);
    this.#emit(`knowledge.permission.${nextState.toLowerCase()}`, updated);
    this.#audit(nextState.toLowerCase(), updated);

    return updated;
  }

  #get(permissionId) {
    const record = this.permissionRegistry.get(permissionId);

    if (!record) {
      throw new Error(`Knowledge permission record not found: ${permissionId}`);
    }

    return record;
  }

  #assertContext(context) {
    if (!context || typeof context !== 'object') {
      throw new Error('Permission context is required.');
    }
  }

  #assertReferences(references) {
    if (!references || typeof references !== 'object') {
      throw new Error('Permission references are required.');
    }

    if (!references.knowledgeAccessRecordId) {
      throw new Error('knowledgeAccessRecordId reference is required.');
    }
  }

  #ensureState(record, allowedStates) {
    if (!allowedStates.includes(record.state)) {
      throw new Error(
        `Invalid permission state transition from ${record.state}. Allowed states: ${allowedStates.join(', ')}`
      );
    }
  }

  #emit(eventName, payload) {
    this.eventBus?.publish?.(eventName, {
      tenantId: payload.tenantId,
      permissionId: payload.id,
      state: payload.state,
      timestamp: this.clock.now()
    });
  }

  #audit(action, record) {
    this.auditHook?.record?.({
      action,
      component: 'AIKnowledgeDecisionKnowledgePermissionManager',
      tenantId: record.tenantId,
      permissionId: record.id,
      state: record.state,
      timestamp: this.clock.now()
    });
  }
}

export default AIKnowledgeDecisionKnowledgePermissionManager;