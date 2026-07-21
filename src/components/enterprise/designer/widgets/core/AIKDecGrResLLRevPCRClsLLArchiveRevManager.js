/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * Component:
 * AIKDecGrResLLRevPCRClsLLArchiveRevManager
 *
 * Scope:
 * Technical infrastructure manager for archive review of lesson learned archive records.
 */

export default class AIKDecGrResLLRevPCRClsLLArchiveRevManager {
  constructor({
    tenantId,
    registry,
    metadataManager,
    configuration = {},
    eventBus,
    auditLogger,
    observability,
    clock = () => new Date()
  } = {}) {
    if (!tenantId) throw new Error("tenantId is required");
    if (!registry) throw new Error("registry is required");

    this.componentName = "AIKDecGrResLLRevPCRClsLLArchiveRevManager";
    this.componentVersion = "1.0.0";

    this.tenantId = tenantId;
    this.registry = registry;
    this.metadataManager = metadataManager;
    this.configuration = Object.freeze({ ...configuration });
    this.eventBus = eventBus;
    this.auditLogger = auditLogger;
    this.observability = observability;
    this.clock = clock;

    this.archiveReviewRecords = new Map();

    Object.freeze(this);
  }

  createArchiveReviewRecord({
    archiveRecordId,
    archiveReference,
    lifecycleState = "ARCHIVE_REVIEW_CREATED",
    ownership = {},
    correlations = {},
    retentionReview = {},
    conservationReview = {},
    integrityChecks = [],
    indexes = [],
    metadata = {}
  } = {}) {
    if (!archiveRecordId) {
      throw new Error("archiveRecordId is required");
    }

    const now = this.clock().toISOString();
    const reviewId = this.#buildReviewId(archiveRecordId);

    const record = Object.freeze({
      reviewId,
      tenantId: this.tenantId,
      archiveRecordId,
      archiveReference: Object.freeze({ ...archiveReference }),
      lifecycleState,
      ownership: Object.freeze({ ...ownership }),
      correlations: Object.freeze({ ...correlations }),
      retentionReview: Object.freeze({ ...retentionReview }),
      conservationReview: Object.freeze({ ...conservationReview }),
      integrityChecks: Object.freeze([...integrityChecks]),
      indexes: Object.freeze([...indexes]),
      metadata: Object.freeze({
        ...metadata,
        componentName: this.componentName,
        componentVersion: this.componentVersion,
        createdAt: now,
        updatedAt: now
      }),
      version: 1,
      snapshots: Object.freeze([]),
      audit: Object.freeze([
        Object.freeze({
          action: "ARCHIVE_REVIEW_CREATED",
          timestamp: now,
          component: this.componentName
        })
      ])
    });

    this.archiveReviewRecords.set(reviewId, record);
    this.#register(record);
    this.#emit("archive.review.created", record);
    this.#observe("archive_review_created", record);
    this.#audit("ARCHIVE_REVIEW_CREATED", record);

    return record;
  }

  getArchiveReviewRecord(reviewId) {
    return this.archiveReviewRecords.get(reviewId) || null;
  }

  listArchiveReviewRecords() {
    return Object.freeze([...this.archiveReviewRecords.values()]);
  }

  advanceLifecycle(reviewId, nextState, metadata = {}) {
    const current = this.#requireRecord(reviewId);
    const now = this.clock().toISOString();

    const updated = Object.freeze({
      ...current,
      lifecycleState: nextState,
      metadata: Object.freeze({
        ...current.metadata,
        ...metadata,
        updatedAt: now
      }),
      version: current.version + 1,
      audit: Object.freeze([
        ...current.audit,
        Object.freeze({
          action: "ARCHIVE_REVIEW_LIFECYCLE_ADVANCED",
          from: current.lifecycleState,
          to: nextState,
          timestamp: now,
          component: this.componentName
        })
      ])
    });

    this.archiveReviewRecords.set(reviewId, updated);
    this.#register(updated);
    this.#emit("archive.review.lifecycle.advanced", updated);
    this.#observe("archive_review_lifecycle_advanced", updated);
    this.#audit("ARCHIVE_REVIEW_LIFECYCLE_ADVANCED", updated);

    return updated;
  }

  createSnapshot(reviewId, reason = "TECHNICAL_REVIEW_SNAPSHOT") {
    const current = this.#requireRecord(reviewId);
    const now = this.clock().toISOString();

    const snapshot = Object.freeze({
      snapshotId: `${reviewId}:snapshot:${current.version}`,
      reviewId,
      tenantId: this.tenantId,
      version: current.version,
      reason,
      createdAt: now,
      payload: this.serialize(reviewId)
    });

    const updated = Object.freeze({
      ...current,
      snapshots: Object.freeze([...current.snapshots, snapshot]),
      metadata: Object.freeze({
        ...current.metadata,
        updatedAt: now
      }),
      audit: Object.freeze([
        ...current.audit,
        Object.freeze({
          action: "ARCHIVE_REVIEW_SNAPSHOT_CREATED",
          snapshotId: snapshot.snapshotId,
          timestamp: now,
          component: this.componentName
        })
      ])
    });

    this.archiveReviewRecords.set(reviewId, updated);
    this.#emit("archive.review.snapshot.created", snapshot);
    this.#observe("archive_review_snapshot_created", updated);
    this.#audit("ARCHIVE_REVIEW_SNAPSHOT_CREATED", updated);

    return snapshot;
  }

  runIntegrityCheck(reviewId, check = {}) {
    const current = this.#requireRecord(reviewId);
    const now = this.clock().toISOString();

    const integrityCheck = Object.freeze({
      checkId: `${reviewId}:integrity:${current.integrityChecks.length + 1}`,
      executedAt: now,
      status: check.status || "RECORDED",
      details: Object.freeze({ ...check.details }),
      component: this.componentName
    });

    const updated = Object.freeze({
      ...current,
      integrityChecks: Object.freeze([
        ...current.integrityChecks,
        integrityCheck
      ]),
      metadata: Object.freeze({
        ...current.metadata,
        updatedAt: now
      }),
      version: current.version + 1,
      audit: Object.freeze([
        ...current.audit,
        Object.freeze({
          action: "ARCHIVE_REVIEW_INTEGRITY_CHECK_RECORDED",
          checkId: integrityCheck.checkId,
          timestamp: now,
          component: this.componentName
        })
      ])
    });

    this.archiveReviewRecords.set(reviewId, updated);
    this.#emit("archive.review.integrity.recorded", integrityCheck);
    this.#observe("archive_review_integrity_recorded", updated);
    this.#audit("ARCHIVE_REVIEW_INTEGRITY_CHECK_RECORDED", updated);

    return integrityCheck;
  }

  serialize(reviewId) {
    const record = this.#requireRecord(reviewId);

    return Object.freeze({
      schema: "inteliora.enterprise.ai.knowledge.archive.review.v1",
      component: this.componentName,
      version: this.componentVersion,
      tenantId: this.tenantId,
      serializedAt: this.clock().toISOString(),
      payload: record
    });
  }

  deserialize(serialized) {
    if (!serialized?.payload?.reviewId) {
      throw new Error("Invalid serialized archive review payload");
    }

    const record = Object.freeze(serialized.payload);
    this.archiveReviewRecords.set(record.reviewId, record);
    this.#register(record);
    this.#emit("archive.review.deserialized", record);
    this.#observe("archive_review_deserialized", record);

    return record;
  }

  #requireRecord(reviewId) {
    const record = this.archiveReviewRecords.get(reviewId);
    if (!record) {
      throw new Error(`Archive review record not found: ${reviewId}`);
    }
    return record;
  }

  #buildReviewId(archiveRecordId) {
    return `${this.tenantId}:archive-review:${archiveRecordId}`;
  }

  #register(record) {
    if (typeof this.registry.register === "function") {
      this.registry.register({
        id: record.reviewId,
        type: "ARCHIVE_REVIEW_RECORD",
        tenantId: this.tenantId,
        component: this.componentName,
        version: record.version,
        metadata: record.metadata
      });
    }
  }

  #emit(eventName, payload) {
    if (typeof this.eventBus?.emit === "function") {
      this.eventBus.emit(eventName, Object.freeze({
        tenantId: this.tenantId,
        component: this.componentName,
        occurredAt: this.clock().toISOString(),
        payload
      }));
    }
  }

  #observe(metricName, record) {
    if (typeof this.observability?.record === "function") {
      this.observability.record(metricName, {
        tenantId: this.tenantId,
        component: this.componentName,
        reviewId: record.reviewId,
        lifecycleState: record.lifecycleState,
        version: record.version
      });
    }
  }

  #audit(action, record) {
    if (typeof this.auditLogger?.log === "function") {
      this.auditLogger.log({
        action,
        tenantId: this.tenantId,
        component: this.componentName,
        reviewId: record.reviewId,
        timestamp: this.clock().toISOString()
      });
    }
  }
}