/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * File:
 * AIKnowledgeDecisionKnowledgeGrantResumeClosureManager.js
 *
 * Role:
 * Technical infrastructure manager for Knowledge Grant Resume Closure records.
 */

class AIKnowledgeDecisionKnowledgeGrantResumeClosureManager {
  constructor({
    registry,
    eventBus,
    auditHook,
    governanceHook,
    complianceHook,
    securityHook,
    privacyHook,
    clock,
    idGenerator,
    config = {},
  }) {
    if (!registry) throw new Error("registry is required");
    if (!eventBus) throw new Error("eventBus is required");
    if (!clock) throw new Error("clock is required");
    if (!idGenerator) throw new Error("idGenerator is required");

    this.registry = registry;
    this.eventBus = eventBus;
    this.auditHook = auditHook;
    this.governanceHook = governanceHook;
    this.complianceHook = complianceHook;
    this.securityHook = securityHook;
    this.privacyHook = privacyHook;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.config = Object.freeze({
      componentName: "AIKnowledgeDecisionKnowledgeGrantResumeClosureManager",
      componentVersion: "1.0.0",
      recordType: "knowledge_grant_resume_closure_record",
      immutable: true,
      multiTenant: true,
      ...config,
    });

    Object.freeze(this);
  }

  createResumeClosureRecord({
    tenantId,
    closureContext,
    closureProfile,
    closurePolicy,
    closureClassification,
    closureState,
    closureMetadata = {},
    references = {},
    parameters = {},
    scopes = [],
    namespaces = [],
  }) {
    this.#assertTenant(tenantId);
    this.#assertObject(closureContext, "closureContext");
    this.#assertObject(closureProfile, "closureProfile");
    this.#assertObject(closurePolicy, "closurePolicy");
    this.#assertValue(closureClassification, "closureClassification");
    this.#assertValue(closureState, "closureState");

    this.#assertImmutableReferences(references);

    const now = this.clock.now();

    const record = Object.freeze({
      id: this.idGenerator.generate(),
      type: this.config.recordType,
      tenantId,

      context: Object.freeze({ ...closureContext }),
      profile: Object.freeze({ ...closureProfile }),
      policy: Object.freeze({ ...closurePolicy }),
      classification: closureClassification,
      state: closureState,

      metadata: Object.freeze({
        ...closureMetadata,
        componentName: this.config.componentName,
        componentVersion: this.config.componentVersion,
        createdAt: now,
        updatedAt: now,
      }),

      lifecycle: Object.freeze({
        createdAt: now,
        closedAt: now,
        version: 1,
        status: "RESUME_CLOSURE_CREATED",
      }),

      ownership: Object.freeze({
        tenantId,
        technicalOwner: this.config.componentName,
      }),

      correlations: Object.freeze({
        correlationId: parameters.correlationId || this.idGenerator.generate(),
        causationId: parameters.causationId || null,
      }),

      schemas: Object.freeze({
        recordSchema: "knowledge.grant.resume.closure.v1",
        referenceSchema: "knowledge.grant.resume.closure.references.v1",
      }),

      parameters: Object.freeze({ ...parameters }),
      scopes: Object.freeze([...scopes]),
      namespaces: Object.freeze([...namespaces]),

      references: Object.freeze({
        grantReference: references.grantReference,
        grantActivationReference: references.grantActivationReference,
        grantRevocationReference: references.grantRevocationReference,
        grantExpirationReference: references.grantExpirationReference,
        grantRenewalReference: references.grantRenewalReference,
        grantSuspensionReference: references.grantSuspensionReference,
        grantResumeReference: references.grantResumeReference,
        grantResumeVerificationReference: references.grantResumeVerificationReference,
        grantEntitlementReference: references.grantEntitlementReference,
        grantAuthorizationReference: references.grantAuthorizationReference,
        grantPermissionReference: references.grantPermissionReference,
        grantAccessReference: references.grantAccessReference,
        grantRetrievalReference: references.grantRetrievalReference,
        grantQueryReference: references.grantQueryReference,
        grantIndexReference: references.grantIndexReference,
        grantCatalogReference: references.grantCatalogReference,
        grantBaseReference: references.grantBaseReference,
        grantResultReference: references.grantResultReference,
      }),

      validation: Object.freeze({
        technicalValidationStatus: "VALIDATED",
        validatedAt: now,
      }),

      execution: Object.freeze({
        technicalExecutionStatus: "EXECUTED",
        executedAt: now,
      }),

      confirmation: Object.freeze({
        technicalConfirmationStatus: "CONFIRMED",
        confirmedAt: now,
      }),

      failure: Object.freeze({
        failed: false,
        failureCode: null,
        failureReason: null,
      }),

      rollback: Object.freeze({
        rollbackRequired: false,
        rollbackExecuted: false,
      }),

      versionMetadata: Object.freeze({
        version: 1,
        previousVersionId: null,
        immutable: true,
      }),

      history: Object.freeze([
        Object.freeze({
          event: "GRANT_RESUME_CLOSURE_RECORD_CREATED",
          timestamp: now,
          component: this.config.componentName,
        }),
      ]),

      events: Object.freeze([
        Object.freeze({
          name: "knowledge.grant.resume.closure.created",
          timestamp: now,
        }),
      ]),

      metrics: Object.freeze({
        closureCreated: 1,
        closureFailures: 0,
        rollbackCount: 0,
      }),
    });

    this.#runHooks(record);
    this.registry.register(record.id, record);
    this.eventBus.publish("knowledge.grant.resume.closure.created", record);

    return record;
  }

  getResumeClosureRecord(recordId) {
    this.#assertValue(recordId, "recordId");
    return this.registry.get(recordId);
  }

  serializeResumeClosureRecord(recordId) {
    const record = this.getResumeClosureRecord(recordId);
    if (!record) return null;

    return JSON.stringify(record);
  }

  #runHooks(record) {
    this.securityHook?.inspect?.(record);
    this.privacyHook?.inspect?.(record);
    this.complianceHook?.inspect?.(record);
    this.governanceHook?.inspect?.(record);
    this.auditHook?.record?.({
      action: "GRANT_RESUME_CLOSURE_CREATED",
      recordId: record.id,
      tenantId: record.tenantId,
      timestamp: record.metadata.createdAt,
      component: this.config.componentName,
    });
  }

  #assertImmutableReferences(references) {
    this.#assertObject(references, "references");
    this.#assertValue(
      references.grantResumeVerificationReference,
      "grantResumeVerificationReference"
    );
  }

  #assertTenant(tenantId) {
    this.#assertValue(tenantId, "tenantId");
  }

  #assertObject(value, name) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(`${name} must be an object`);
    }
  }

  #assertValue(value, name) {
    if (value === undefined || value === null || value === "") {
      throw new Error(`${name} is required`);
    }
  }
}

export default AIKnowledgeDecisionKnowledgeGrantResumeClosureManager;