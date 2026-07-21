/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * Component:
 * AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewClosureLessonsLearnedManager
 *
 * Scope:
 * Infrastructure-only manager for lesson learned records derived from the
 * technical closure of the post-closure review closure process of Knowledge Base
 * grant resume lessons learned.
 *
 * This component is:
 * - immutable
 * - metadata-driven
 * - registry-driven
 * - configuration-driven
 * - event-driven
 * - multi-tenant
 * - observable
 * - serializable
 * - versionable
 * - governance-ready
 * - compliance-ready
 * - security-ready
 * - privacy-ready
 *
 * This component does NOT implement:
 * - AI
 * - LLM
 * - Prompting
 * - RAG
 * - Embeddings
 * - Vector DB
 * - NLP
 * - Semantic Search
 * - Primary scoring
 * - Primary ranking
 * - Primary selection
 * - Substantive decision support
 * - Application business logic
 */

const COMPONENT_ID =
  'AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewClosureLessonsLearnedManager';

const COMPONENT_VERSION = '1.0.0';

const COMPONENT_SCOPE =
  'knowledge-grant-resume-lessons-learned-review-post-closure-review-closure-lessons-learned';

const UPSTREAM_COMPONENT =
  'AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewClosureManager';

const IMMUTABILITY_POLICY = Object.freeze({
  mutable: false,
  appendOnly: true,
  destructiveUpdatesAllowed: false,
  deletionAllowed: false,
  versionRequired: true,
  auditRequired: true,
});

const REGISTRY = Object.freeze({
  componentId: COMPONENT_ID,
  version: COMPONENT_VERSION,
  scope: COMPONENT_SCOPE,
  upstreamComponent: UPSTREAM_COMPONENT,
  layer: 'AI_KNOWLEDGE_LAYER',
  type: 'ENTERPRISE_INFRASTRUCTURE_MANAGER',
  category: 'KNOWLEDGE_GRANT_RESUME_LESSONS_LEARNED_REVIEW_POST_CLOSURE_REVIEW_CLOSURE_LESSONS_LEARNED',
});

const TECHNICAL_DOMAINS = Object.freeze([
  'records',
  'contexts',
  'profiles',
  'policies',
  'classifications',
  'states',
  'metadata',
  'lifecycle',
  'ownership',
  'correlations',
  'schemas',
  'parameters',
  'scopes',
  'constraints',
  'events',
  'audit',
  'observability',
  'lineage',
  'governance',
  'compliance',
  'security',
  'privacy',
]);

const EVENT_TYPES = Object.freeze({
  REGISTERED: `${COMPONENT_SCOPE}.registered`,
  VALIDATED: `${COMPONENT_SCOPE}.validated`,
  SERIALIZED: `${COMPONENT_SCOPE}.serialized`,
  VERSIONED: `${COMPONENT_SCOPE}.versioned`,
  OBSERVED: `${COMPONENT_SCOPE}.observed`,
});

const createTimestamp = () => new Date().toISOString();

const deepFreeze = (value) => {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) {
    return value;
  }

  Object.getOwnPropertyNames(value).forEach((property) => {
    deepFreeze(value[property]);
  });

  return Object.freeze(value);
};

const createEvent = (type, payload = {}) =>
  deepFreeze({
    type,
    componentId: COMPONENT_ID,
    scope: COMPONENT_SCOPE,
    timestamp: createTimestamp(),
    payload,
  });

const validateTenant = (tenantId) => {
  if (!tenantId || typeof tenantId !== 'string') {
    throw new Error(`${COMPONENT_ID}: tenantId is required and must be a string.`);
  }
};

const validateRecord = (record) => {
  if (!record || typeof record !== 'object') {
    throw new Error(`${COMPONENT_ID}: record must be an object.`);
  }

  if (record.sourceComponent !== UPSTREAM_COMPONENT) {
    throw new Error(
      `${COMPONENT_ID}: record sourceComponent must be ${UPSTREAM_COMPONENT}.`
    );
  }

  return true;
};

class AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewClosureLessonsLearnedManager {
  constructor(configuration = {}) {
    this.registry = REGISTRY;
    this.configuration = deepFreeze({
      componentId: COMPONENT_ID,
      version: COMPONENT_VERSION,
      scope: COMPONENT_SCOPE,
      upstreamComponent: UPSTREAM_COMPONENT,
      immutabilityPolicy: IMMUTABILITY_POLICY,
      technicalDomains: TECHNICAL_DOMAINS,
      ...configuration,
    });

    this.events = [];
  }

  getRegistry() {
    return this.registry;
  }

  getConfiguration() {
    return this.configuration;
  }

  getTechnicalDomains() {
    return TECHNICAL_DOMAINS;
  }

  registerLessonLearnedRecord({ tenantId, record }) {
    validateTenant(tenantId);
    validateRecord(record);

    const registeredRecord = deepFreeze({
      id: record.id,
      tenantId,
      scope: COMPONENT_SCOPE,
      sourceComponent: UPSTREAM_COMPONENT,
      componentId: COMPONENT_ID,
      version: COMPONENT_VERSION,
      metadata: {
        createdAt: createTimestamp(),
        immutable: true,
        governanceReady: true,
        complianceReady: true,
        securityReady: true,
        privacyReady: true,
        ...record.metadata,
      },
      payload: record.payload || {},
    });

    this.events.push(
      createEvent(EVENT_TYPES.REGISTERED, {
        tenantId,
        recordId: registeredRecord.id,
      })
    );

    return registeredRecord;
  }

  validateInfrastructureRecord(record) {
    validateRecord(record);

    const event = createEvent(EVENT_TYPES.VALIDATED, {
      recordId: record.id,
      valid: true,
    });

    this.events.push(event);

    return deepFreeze({
      valid: true,
      componentId: COMPONENT_ID,
      scope: COMPONENT_SCOPE,
      event,
    });
  }

  serialize(record) {
    validateRecord(record);

    const serialized = JSON.stringify({
      componentId: COMPONENT_ID,
      scope: COMPONENT_SCOPE,
      version: COMPONENT_VERSION,
      serializedAt: createTimestamp(),
      record,
    });

    this.events.push(
      createEvent(EVENT_TYPES.SERIALIZED, {
        recordId: record.id,
      })
    );

    return serialized;
  }

  createVersion(record, versionLabel) {
    validateRecord(record);

    if (!versionLabel || typeof versionLabel !== 'string') {
      throw new Error(`${COMPONENT_ID}: versionLabel is required.`);
    }

    const versionedRecord = deepFreeze({
      ...record,
      versionLabel,
      versionedAt: createTimestamp(),
      versionedByComponent: COMPONENT_ID,
      immutable: true,
    });

    this.events.push(
      createEvent(EVENT_TYPES.VERSIONED, {
        recordId: record.id,
        versionLabel,
      })
    );

    return versionedRecord;
  }

  observe() {
    const observation = deepFreeze({
      componentId: COMPONENT_ID,
      scope: COMPONENT_SCOPE,
      version: COMPONENT_VERSION,
      upstreamComponent: UPSTREAM_COMPONENT,
      eventsCount: this.events.length,
      observedAt: createTimestamp(),
      status: 'operational',
    });

    this.events.push(createEvent(EVENT_TYPES.OBSERVED, observation));

    return observation;
  }

  getEvents() {
    return deepFreeze([...this.events]);
  }
}

export default AIKnowledgeDecisionKnowledgeGrantResumeLessonsLearnedReviewPostClosureReviewClosureLessonsLearnedManager;

export {
  COMPONENT_ID,
  COMPONENT_VERSION,
  COMPONENT_SCOPE,
  UPSTREAM_COMPONENT,
  REGISTRY,
  TECHNICAL_DOMAINS,
  EVENT_TYPES,
  IMMUTABILITY_POLICY,
};