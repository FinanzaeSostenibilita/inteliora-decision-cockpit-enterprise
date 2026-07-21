/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeMigrationManager
 *
 * Enterprise manager dedicated exclusively to Knowledge Layer Migration governance,
 * metadata, registry, lifecycle, planning, validation, compatibility, consistency,
 * integrity, reporting, import/export and governance hooks.
 *
 * No AI inference, no retrieval, no embedding, no RAG, no provider execution.
 */

export default class AIKnowledgeMigrationManager {
  constructor({
    tenantId = 'default',
    executionContext = {},
    decisionContext = {},
    eventBus = null,
    logger = console,
    governanceManager = null,
    complianceManager = null,
    securityManager = null,
    privacyManager = null,
    clock = () => new Date()
  } = {}) {
    this.tenantId = tenantId;
    this.executionContext = Object.freeze({ ...executionContext });
    this.decisionContext = Object.freeze({ ...decisionContext });

    this.eventBus = eventBus;
    this.logger = logger;
    this.governanceManager = governanceManager;
    this.complianceManager = complianceManager;
    this.securityManager = securityManager;
    this.privacyManager = privacyManager;
    this.clock = clock;

    this.registry = new Map();
    this.policies = new Map();
    this.rules = new Map();
    this.domains = new Map();
    this.categories = new Map();
    this.taxonomies = new Map();
    this.sessions = new Map();
    this.plans = new Map();
    this.reports = new Map();
    this.inventory = new Map();
    this.catalog = new Map();

    this.statistics = {
      registeredMigrations: 0,
      plannedMigrations: 0,
      activeSessions: 0,
      completedSessions: 0,
      failedSessions: 0,
      validationFailures: 0,
      verificationFailures: 0,
      compatibilityFailures: 0,
      integrityFailures: 0,
      rollbackRegistered: 0,
      importedItems: 0,
      exportedItems: 0
    };

    this.lock = Promise.resolve();

    this.defaultLevels = Object.freeze([
      'metadata',
      'configuration',
      'registry',
      'domain',
      'component',
      'service',
      'resource',
      'tenant',
      'system'
    ]);

    this.defaultLifecycle = Object.freeze([
      'draft',
      'registered',
      'validated',
      'planned',
      'scheduled',
      'ready',
      'running',
      'verified',
      'completed',
      'failed',
      'rolled_back',
      'cancelled'
    ]);

    this.emit('knowledge:migration:manager:initialized', {
      tenantId: this.tenantId,
      timestamp: this.now()
    });
  }

  now() {
    return this.clock().toISOString();
  }

  async synchronized(operation) {
    const previous = this.lock;
    let release;
    this.lock = new Promise(resolve => {
      release = resolve;
    });

    await previous;

    try {
      return await operation();
    } finally {
      release();
    }
  }

  emit(eventName, payload = {}) {
    const event = {
      eventName,
      tenantId: this.tenantId,
      timestamp: this.now(),
      executionContext: this.executionContext,
      decisionContext: this.decisionContext,
      payload
    };

    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, event);
    }

    return event;
  }

  assertString(value, name) {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new TypeError(`${name} must be a non-empty string`);
    }
  }

  assertObject(value, name) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError(`${name} must be an object`);
    }
  }

  normalizeId(value) {
    return String(value).trim();
  }

  createEnvelope(type, payload = {}) {
    return Object.freeze({
      id: payload.id ? this.normalizeId(payload.id) : crypto.randomUUID(),
      type,
      tenantId: payload.tenantId || this.tenantId,
      name: payload.name || type,
      description: payload.description || '',
      version: payload.version || '1.0.0',
      status: payload.status || 'draft',
      classification: payload.classification || 'internal',
      domain: payload.domain || 'general',
      category: payload.category || 'default',
      level: payload.level || 'metadata',
      scope: Object.freeze({ ...(payload.scope || {}) }),
      metadata: Object.freeze({ ...(payload.metadata || {}) }),
      tags: Object.freeze([...(payload.tags || [])]),
      createdAt: payload.createdAt || this.now(),
      updatedAt: this.now()
    });
  }

  async registerMigration(definition) {
    return this.synchronized(async () => {
      this.assertObject(definition, 'definition');
      this.assertString(definition.name, 'definition.name');

      const migration = this.createEnvelope('knowledge_migration', {
        ...definition,
        status: 'registered'
      });

      this.registry.set(migration.id, Object.freeze({
        ...migration,
        source: Object.freeze({ ...(definition.source || {}) }),
        target: Object.freeze({ ...(definition.target || {}) }),
        components: Object.freeze([...(definition.components || [])]),
        services: Object.freeze([...(definition.services || [])]),
        resources: Object.freeze([...(definition.resources || [])]),
        dependencies: Object.freeze([...(definition.dependencies || [])]),
        mapping: Object.freeze({ ...(definition.mapping || {}) }),
        transformationMetadata: Object.freeze({
          ...(definition.transformationMetadata || {})
        }),
        conversionMetadata: Object.freeze({
          ...(definition.conversionMetadata || {})
        }),
        executionMetadata: Object.freeze({
          ...(definition.executionMetadata || {})
        }),
        statusMetadata: Object.freeze({
          registeredAt: this.now(),
          registeredBy: definition.registeredBy || 'system'
        }),
        healthMetadata: Object.freeze({ state: 'registered' }),
        errorMetadata: Object.freeze({}),
        failureMetadata: Object.freeze({}),
        rollbackMetadata: Object.freeze({
          rollbackAvailable: Boolean(definition.rollbackAvailable),
          rollbackStrategy: definition.rollbackStrategy || 'manual'
        })
      }));

      this.statistics.registeredMigrations += 1;

      await this.runHooks('register', migration);

      this.emit('knowledge:migration:registered', {
        migrationId: migration.id
      });

      return this.registry.get(migration.id);
    });
  }

  registerPolicy(policy) {
    this.assertObject(policy, 'policy');
    this.assertString(policy.name, 'policy.name');

    const entity = this.createEnvelope('migration_policy', {
      ...policy,
      status: 'active'
    });

    this.policies.set(entity.id, entity);
    this.emit('knowledge:migration:policy:registered', { policyId: entity.id });

    return entity;
  }

  registerRule(rule) {
    this.assertObject(rule, 'rule');
    this.assertString(rule.name, 'rule.name');

    if (typeof rule.evaluate !== 'function') {
      throw new TypeError('rule.evaluate must be a function');
    }

    const entity = Object.freeze({
      ...this.createEnvelope('migration_rule', {
        ...rule,
        status: 'active'
      }),
      evaluate: rule.evaluate
    });

    this.rules.set(entity.id, entity);
    this.emit('knowledge:migration:rule:registered', { ruleId: entity.id });

    return entity;
  }

  registerDomain(domain) {
    const entity = this.createEnvelope('migration_domain', domain);
    this.domains.set(entity.id, entity);
    return entity;
  }

  registerCategory(category) {
    const entity = this.createEnvelope('migration_category', category);
    this.categories.set(entity.id, entity);
    return entity;
  }

  registerTaxonomy(taxonomy) {
    const entity = this.createEnvelope('migration_taxonomy', taxonomy);
    this.taxonomies.set(entity.id, entity);
    return entity;
  }

  createPlan({ migrationId, strategy = 'sequential', schedule = {}, ordering = [], dependencies = [] }) {
    this.assertString(migrationId, 'migrationId');

    const migration = this.registry.get(migrationId);
    if (!migration) {
      throw new Error(`Migration not found: ${migrationId}`);
    }

    const plan = Object.freeze({
      id: crypto.randomUUID(),
      tenantId: this.tenantId,
      migrationId,
      strategy,
      schedule: Object.freeze({ ...schedule }),
      ordering: Object.freeze([...ordering]),
      dependencies: Object.freeze([...dependencies]),
      status: 'planned',
      createdAt: this.now(),
      updatedAt: this.now()
    });

    this.plans.set(plan.id, plan);
    this.statistics.plannedMigrations += 1;

    this.emit('knowledge:migration:plan:created', {
      planId: plan.id,
      migrationId
    });

    return plan;
  }

  async validateMigration(migrationId) {
    this.assertString(migrationId, 'migrationId');

    const migration = this.registry.get(migrationId);
    if (!migration) {
      throw new Error(`Migration not found: ${migrationId}`);
    }

    const failures = [];

    for (const rule of this.rules.values()) {
      const result = await rule.evaluate({
        migration,
        tenantId: this.tenantId,
        executionContext: this.executionContext,
        decisionContext: this.decisionContext
      });

      if (result !== true) {
        failures.push({
          ruleId: rule.id,
          ruleName: rule.name,
          reason: typeof result === 'string' ? result : 'Rule evaluation failed'
        });
      }
    }

    if (failures.length > 0) {
      this.statistics.validationFailures += failures.length;
    }

    const report = Object.freeze({
      id: crypto.randomUUID(),
      type: 'validation',
      migrationId,
      valid: failures.length === 0,
      failures: Object.freeze(failures),
      createdAt: this.now()
    });

    this.reports.set(report.id, report);

    this.emit('knowledge:migration:validated', {
      migrationId,
      valid: report.valid,
      reportId: report.id
    });

    return report;
  }

  verifyMigration(migrationId, verificationMetadata = {}) {
    this.assertString(migrationId, 'migrationId');

    const migration = this.registry.get(migrationId);
    if (!migration) {
      throw new Error(`Migration not found: ${migrationId}`);
    }

    const requiredKeys = ['source', 'target', 'mapping'];
    const failures = requiredKeys
      .filter(key => !migration[key])
      .map(key => ({
        key,
        reason: `Missing migration ${key}`
      }));

    if (failures.length > 0) {
      this.statistics.verificationFailures += failures.length;
    }

    const report = Object.freeze({
      id: crypto.randomUUID(),
      type: 'verification',
      migrationId,
      verified: failures.length === 0,
      failures: Object.freeze(failures),
      metadata: Object.freeze({ ...verificationMetadata }),
      createdAt: this.now()
    });

    this.reports.set(report.id, report);

    this.emit('knowledge:migration:verified', {
      migrationId,
      verified: report.verified,
      reportId: report.id
    });

    return report;
  }

  checkCompatibility(migrationId, compatibilityMatrix = {}) {
    this.assertString(migrationId, 'migrationId');

    const migration = this.registry.get(migrationId);
    if (!migration) {
      throw new Error(`Migration not found: ${migrationId}`);
    }

    const sourceVersion = migration.source?.version || 'unknown';
    const targetVersion = migration.target?.version || 'unknown';
    const key = `${sourceVersion}->${targetVersion}`;
    const compatible = compatibilityMatrix[key] !== false;

    if (!compatible) {
      this.statistics.compatibilityFailures += 1;
    }

    const report = Object.freeze({
      id: crypto.randomUUID(),
      type: 'compatibility',
      migrationId,
      compatible,
      sourceVersion,
      targetVersion,
      matrixKey: key,
      createdAt: this.now()
    });

    this.reports.set(report.id, report);

    this.emit('knowledge:migration:compatibility:checked', {
      migrationId,
      compatible,
      reportId: report.id
    });

    return report;
  }

  checkIntegrity(migrationId) {
    this.assertString(migrationId, 'migrationId');

    const migration = this.registry.get(migrationId);
    if (!migration) {
      throw new Error(`Migration not found: ${migrationId}`);
    }

    const failures = [];

    if (!migration.id || !migration.name || !migration.version) {
      failures.push({
        reason: 'Migration identity metadata is incomplete'
      });
    }

    if (!migration.source || !migration.target) {
      failures.push({
        reason: 'Migration source or target metadata is incomplete'
      });
    }

    if (!migration.lifecycle && !this.defaultLifecycle.includes(migration.status)) {
      failures.push({
        reason: `Invalid migration lifecycle status: ${migration.status}`
      });
    }

    if (failures.length > 0) {
      this.statistics.integrityFailures += failures.length;
    }

    const report = Object.freeze({
      id: crypto.randomUUID(),
      type: 'integrity',
      migrationId,
      healthy: failures.length === 0,
      failures: Object.freeze(failures),
      createdAt: this.now()
    });

    this.reports.set(report.id, report);

    this.emit('knowledge:migration:integrity:checked', {
      migrationId,
      healthy: report.healthy,
      reportId: report.id
    });

    return report;
  }

  startSession({ migrationId, planId = null, context = {} }) {
    this.assertString(migrationId, 'migrationId');

    if (!this.registry.has(migrationId)) {
      throw new Error(`Migration not found: ${migrationId}`);
    }

    if (planId && !this.plans.has(planId)) {
      throw new Error(`Migration plan not found: ${planId}`);
    }

    const session = Object.freeze({
      id: crypto.randomUUID(),
      tenantId: this.tenantId,
      migrationId,
      planId,
      status: 'running',
      context: Object.freeze({ ...context }),
      startedAt: this.now(),
      completedAt: null,
      failedAt: null
    });

    this.sessions.set(session.id, session);
    this.statistics.activeSessions += 1;

    this.emit('knowledge:migration:session:started', {
      sessionId: session.id,
      migrationId
    });

    return session;
  }

  completeSession(sessionId, statusMetadata = {}) {
    this.assertString(sessionId, 'sessionId');

    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Migration session not found: ${sessionId}`);
    }

    const completed = Object.freeze({
      ...session,
      status: 'completed',
      statusMetadata: Object.freeze({ ...statusMetadata }),
      completedAt: this.now()
    });

    this.sessions.set(sessionId, completed);
    this.statistics.activeSessions = Math.max(0, this.statistics.activeSessions - 1);
    this.statistics.completedSessions += 1;

    this.emit('knowledge:migration:session:completed', {
      sessionId,
      migrationId: session.migrationId
    });

    return completed;
  }

  failSession(sessionId, failureMetadata = {}) {
    this.assertString(sessionId, 'sessionId');

    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`Migration session not found: ${sessionId}`);
    }

    const failed = Object.freeze({
      ...session,
      status: 'failed',
      failureMetadata: Object.freeze({ ...failureMetadata }),
      failedAt: this.now()
    });

    this.sessions.set(sessionId, failed);
    this.statistics.activeSessions = Math.max(0, this.statistics.activeSessions - 1);
    this.statistics.failedSessions += 1;

    this.emit('knowledge:migration:session:failed', {
      sessionId,
      migrationId: session.migrationId
    });

    return failed;
  }

  registerRollbackMetadata(migrationId, rollbackMetadata = {}) {
    this.assertString(migrationId, 'migrationId');

    const migration = this.registry.get(migrationId);
    if (!migration) {
      throw new Error(`Migration not found: ${migrationId}`);
    }

    const updated = Object.freeze({
      ...migration,
      rollbackMetadata: Object.freeze({
        ...migration.rollbackMetadata,
        ...rollbackMetadata,
        updatedAt: this.now()
      }),
      updatedAt: this.now()
    });

    this.registry.set(migrationId, updated);
    this.statistics.rollbackRegistered += 1;

    this.emit('knowledge:migration:rollback:metadata:registered', {
      migrationId
    });

    return updated;
  }

  addInventoryItem(item) {
    const entity = this.createEnvelope('migration_inventory_item', item);
    this.inventory.set(entity.id, entity);
    return entity;
  }

  addCatalogItem(item) {
    const entity = this.createEnvelope('migration_catalog_item', item);
    this.catalog.set(entity.id, entity);
    return entity;
  }

  searchMigrations(query = {}) {
    this.assertObject(query, 'query');

    return [...this.registry.values()].filter(item => {
      return Object.entries(query).every(([key, value]) => item[key] === value);
    });
  }

  queryMigrations(predicate) {
    if (typeof predicate !== 'function') {
      throw new TypeError('predicate must be a function');
    }

    return [...this.registry.values()].filter(predicate);
  }

  serialize() {
    return JSON.stringify({
      tenantId: this.tenantId,
      registry: [...this.registry.entries()],
      policies: [...this.policies.entries()],
      domains: [...this.domains.entries()],
      categories: [...this.categories.entries()],
      taxonomies: [...this.taxonomies.entries()],
      sessions: [...this.sessions.entries()],
      plans: [...this.plans.entries()],
      reports: [...this.reports.entries()],
      inventory: [...this.inventory.entries()],
      catalog: [...this.catalog.entries()],
      statistics: this.statistics,
      exportedAt: this.now()
    });
  }

  export() {
    this.statistics.exportedItems += this.registry.size;

    this.emit('knowledge:migration:exported', {
      count: this.registry.size
    });

    return this.serialize();
  }

  import(serializedPayload) {
    this.assertString(serializedPayload, 'serializedPayload');

    const payload = JSON.parse(serializedPayload);

    const assignMap = (target, entries) => {
      target.clear();
      for (const [key, value] of entries || []) {
        target.set(key, Object.freeze(value));
      }
    };

    assignMap(this.registry, payload.registry);
    assignMap(this.policies, payload.policies);
    assignMap(this.domains, payload.domains);
    assignMap(this.categories, payload.categories);
    assignMap(this.taxonomies, payload.taxonomies);
    assignMap(this.sessions, payload.sessions);
    assignMap(this.plans, payload.plans);
    assignMap(this.reports, payload.reports);
    assignMap(this.inventory, payload.inventory);
    assignMap(this.catalog, payload.catalog);

    this.statistics.importedItems += this.registry.size;

    this.emit('knowledge:migration:imported', {
      count: this.registry.size
    });

    return {
      imported: true,
      count: this.registry.size,
      importedAt: this.now()
    };
  }

  createReport(type, payload = {}) {
    this.assertString(type, 'type');

    const report = Object.freeze({
      id: crypto.randomUUID(),
      type,
      tenantId: this.tenantId,
      payload: Object.freeze({ ...payload }),
      statistics: Object.freeze({ ...this.statistics }),
      createdAt: this.now()
    });

    this.reports.set(report.id, report);

    this.emit('knowledge:migration:report:created', {
      reportId: report.id,
      type
    });

    return report;
  }

  getStatistics() {
    return Object.freeze({
      ...this.statistics,
      registrySize: this.registry.size,
      policyCount: this.policies.size,
      ruleCount: this.rules.size,
      domainCount: this.domains.size,
      categoryCount: this.categories.size,
      taxonomyCount: this.taxonomies.size,
      sessionCount: this.sessions.size,
      planCount: this.plans.size,
      reportCount: this.reports.size,
      inventoryCount: this.inventory.size,
      catalogCount: this.catalog.size,
      generatedAt: this.now()
    });
  }

  getTrendsMetadata() {
    return Object.freeze({
      tenantId: this.tenantId,
      completedSessions: this.statistics.completedSessions,
      failedSessions: this.statistics.failedSessions,
      validationFailures: this.statistics.validationFailures,
      verificationFailures: this.statistics.verificationFailures,
      compatibilityFailures: this.statistics.compatibilityFailures,
      integrityFailures: this.statistics.integrityFailures,
      generatedAt: this.now()
    });
  }

  getSDK() {
    return Object.freeze({
      registerMigration: this.registerMigration.bind(this),
      registerPolicy: this.registerPolicy.bind(this),
      registerRule: this.registerRule.bind(this),
      createPlan: this.createPlan.bind(this),
      validateMigration: this.validateMigration.bind(this),
      verifyMigration: this.verifyMigration.bind(this),
      checkCompatibility: this.checkCompatibility.bind(this),
      checkIntegrity: this.checkIntegrity.bind(this),
      startSession: this.startSession.bind(this),
      completeSession: this.completeSession.bind(this),
      failSession: this.failSession.bind(this),
      searchMigrations: this.searchMigrations.bind(this),
      queryMigrations: this.queryMigrations.bind(this),
      export: this.export.bind(this),
      import: this.import.bind(this),
      getStatistics: this.getStatistics.bind(this)
    });
  }

  async runHooks(action, payload) {
    const hookPayload = {
      action,
      tenantId: this.tenantId,
      payload,
      executionContext: this.executionContext,
      decisionContext: this.decisionContext,
      timestamp: this.now()
    };

    if (this.governanceManager?.handleKnowledgeMigrationHook) {
      await this.governanceManager.handleKnowledgeMigrationHook(hookPayload);
    }

    if (this.complianceManager?.handleKnowledgeMigrationHook) {
      await this.complianceManager.handleKnowledgeMigrationHook(hookPayload);
    }

    if (this.securityManager?.handleKnowledgeMigrationHook) {
      await this.securityManager.handleKnowledgeMigrationHook(hookPayload);
    }

    if (this.privacyManager?.handleKnowledgeMigrationHook) {
      await this.privacyManager.handleKnowledgeMigrationHook(hookPayload);
    }

    return hookPayload;
  }
}