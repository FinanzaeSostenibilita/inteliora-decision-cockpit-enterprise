/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Knowledge Layer
 *
 * AIKnowledgeRiskManager.js
 *
 * Enterprise Risk Management Manager for Knowledge Layer.
 * No AI execution, no inference, no retrieval, no embeddings, no RAG.
 */

export default class AIKnowledgeRiskManager {
  constructor(dependencies = {}) {
    this.registry = new Map();
    this.events = [];
    this.snapshots = new Map();

    this.config = Object.freeze({
      strictValidation: true,
      enableAudit: true,
      enableEvents: true,
      tenantIsolation: true,
      ...dependencies.config
    });

    this.clock = dependencies.clock || (() => new Date().toISOString());
    this.idGenerator =
      dependencies.idGenerator ||
      (() => `risk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

    this.auditHook = dependencies.auditHook || null;
    this.governanceHook = dependencies.governanceHook || null;

    this.statistics = {
      created: 0,
      updated: 0,
      validated: 0,
      accepted: 0,
      escalated: 0,
      exceptions: 0,
      archived: 0,
      restored: 0
    };
  }

  createRisk(input = {}, context = {}) {
    const risk = this.#normalizeRisk(input, context);
    this.#validateRisk(risk);

    if (this.registry.has(risk.id)) {
      throw new Error(`Risk already exists: ${risk.id}`);
    }

    this.registry.set(risk.id, risk);
    this.statistics.created++;

    this.#emit("RISK_CREATED", risk, context);
    this.#audit("CREATE", risk, context);

    return structuredClone(risk);
  }

  updateRisk(riskId, updates = {}, context = {}) {
    const current = this.#requireRisk(riskId);

    const updated = {
      ...current,
      ...updates,
      id: current.id,
      version: current.version + 1,
      metadata: {
        ...current.metadata,
        ...(updates.metadata || {}),
        updatedAt: this.clock(),
        updatedBy: context.actor || "system"
      }
    };

    this.#validateRisk(updated);

    this.registry.set(riskId, updated);
    this.statistics.updated++;

    this.#emit("RISK_UPDATED", updated, context);
    this.#audit("UPDATE", updated, context);

    return structuredClone(updated);
  }

  classifyRisk(riskId, classification = {}, context = {}) {
    return this.updateRisk(
      riskId,
      {
        classification: {
          domain: classification.domain || "knowledge",
          category: classification.category || "operational",
          taxonomy: classification.taxonomy || [],
          severity: classification.severity || "medium",
          probability: classification.probability || "medium",
          impact: classification.impact || "medium"
        }
      },
      context
    );
  }

  mapControls(riskId, controls = [], context = {}) {
    if (!Array.isArray(controls)) {
      throw new Error("Risk controls must be an array.");
    }

    return this.updateRisk(
      riskId,
      {
        controls: controls.map((control) => ({
          id: control.id || this.idGenerator(),
          name: control.name,
          type: control.type || "preventive",
          owner: control.owner || null,
          effectiveness: control.effectiveness || "undefined",
          metadata: control.metadata || {}
        }))
      },
      context
    );
  }

  setThresholds(riskId, thresholds = {}, context = {}) {
    return this.updateRisk(
      riskId,
      {
        thresholds: {
          low: thresholds.low ?? 25,
          medium: thresholds.medium ?? 50,
          high: thresholds.high ?? 75,
          critical: thresholds.critical ?? 90
        }
      },
      context
    );
  }

  setRiskScores(riskId, scores = {}, context = {}) {
    return this.updateRisk(
      riskId,
      {
        scoring: {
          inherentRisk: scores.inherentRisk ?? null,
          residualRisk: scores.residualRisk ?? null,
          indicators: scores.indicators || [],
          lastMeasuredAt: this.clock()
        }
      },
      context
    );
  }

  acceptRisk(riskId, acceptance = {}, context = {}) {
    const risk = this.updateRisk(
      riskId,
      {
        acceptance: {
          accepted: true,
          acceptedBy: acceptance.acceptedBy || context.actor || "system",
          acceptedAt: this.clock(),
          reason: acceptance.reason || "Risk accepted",
          expiryDate: acceptance.expiryDate || null
        },
        lifecycle: "accepted"
      },
      context
    );

    this.statistics.accepted++;
    this.#emit("RISK_ACCEPTED", risk, context);

    return risk;
  }

  escalateRisk(riskId, escalation = {}, context = {}) {
    const risk = this.updateRisk(
      riskId,
      {
        escalation: {
          level: escalation.level || "governance",
          target: escalation.target || null,
          reason: escalation.reason || "Risk escalation requested",
          escalatedAt: this.clock(),
          escalatedBy: context.actor || "system"
        },
        lifecycle: "escalated"
      },
      context
    );

    this.statistics.escalated++;
    this.#emit("RISK_ESCALATED", risk, context);

    return risk;
  }

  registerException(riskId, exception = {}, context = {}) {
    const current = this.#requireRisk(riskId);

    const exceptions = [
      ...current.exceptions,
      {
        id: exception.id || this.idGenerator(),
        reason: exception.reason || "Risk exception",
        approvedBy: exception.approvedBy || null,
        validUntil: exception.validUntil || null,
        createdAt: this.clock(),
        metadata: exception.metadata || {}
      }
    ];

    const risk = this.updateRisk(riskId, { exceptions }, context);
    this.statistics.exceptions++;

    return risk;
  }

  archiveRisk(riskId, context = {}) {
    const risk = this.updateRisk(
      riskId,
      {
        lifecycle: "archived",
        archivedAt: this.clock()
      },
      context
    );

    this.statistics.archived++;
    return risk;
  }

  validateRisk(riskId, context = {}) {
    const risk = this.#requireRisk(riskId);
    this.#validateRisk(risk);

    this.statistics.validated++;
    this.#emit("RISK_VALIDATED", risk, context);
    this.#audit("VALIDATE", risk, context);

    return true;
  }

  getRisk(riskId) {
    return structuredClone(this.#requireRisk(riskId));
  }

  listRisks(filter = {}) {
    return Array.from(this.registry.values())
      .filter((risk) => this.#matchesFilter(risk, filter))
      .map((risk) => structuredClone(risk));
  }

  searchRisks(query = {}) {
    return this.listRisks(query);
  }

  queryRisks(predicate) {
    if (typeof predicate !== "function") {
      throw new Error("Risk query predicate must be a function.");
    }

    return Array.from(this.registry.values())
      .filter(predicate)
      .map((risk) => structuredClone(risk));
  }

  exportRisks(filter = {}) {
    return JSON.stringify(
      {
        exportedAt: this.clock(),
        version: "1.0.0",
        risks: this.listRisks(filter),
        statistics: this.getStatistics()
      },
      null,
      2
    );
  }

  importRisks(payload, context = {}) {
    const parsed = typeof payload === "string" ? JSON.parse(payload) : payload;

    if (!parsed || !Array.isArray(parsed.risks)) {
      throw new Error("Invalid risk import payload.");
    }

    parsed.risks.forEach((risk) => {
      this.#validateRisk(risk);
      this.registry.set(risk.id, risk);
      this.#emit("RISK_IMPORTED", risk, context);
      this.#audit("IMPORT", risk, context);
    });

    return parsed.risks.length;
  }

  createSnapshot(name = `snapshot_${this.clock()}`) {
    const snapshot = {
      name,
      createdAt: this.clock(),
      risks: this.listRisks(),
      statistics: this.getStatistics()
    };

    this.snapshots.set(name, snapshot);
    return structuredClone(snapshot);
  }

  restoreSnapshot(name, context = {}) {
    const snapshot = this.snapshots.get(name);

    if (!snapshot) {
      throw new Error(`Risk snapshot not found: ${name}`);
    }

    this.registry.clear();

    snapshot.risks.forEach((risk) => {
      this.registry.set(risk.id, risk);
    });

    this.statistics.restored++;
    this.#emit("RISK_SNAPSHOT_RESTORED", snapshot, context);

    return structuredClone(snapshot);
  }

  getStatistics() {
    const risks = Array.from(this.registry.values());

    return structuredClone({
      ...this.statistics,
      total: risks.length,
      byLifecycle: this.#countBy(risks, "lifecycle"),
      bySeverity: this.#countByNested(risks, ["classification", "severity"]),
      byDomain: this.#countByNested(risks, ["classification", "domain"]),
      events: this.events.length
    });
  }

  getEvents() {
    return structuredClone(this.events);
  }

  getSDK() {
    return Object.freeze({
      create: this.createRisk.bind(this),
      update: this.updateRisk.bind(this),
      get: this.getRisk.bind(this),
      list: this.listRisks.bind(this),
      search: this.searchRisks.bind(this),
      validate: this.validateRisk.bind(this),
      export: this.exportRisks.bind(this),
      import: this.importRisks.bind(this),
      snapshot: this.createSnapshot.bind(this),
      restore: this.restoreSnapshot.bind(this),
      statistics: this.getStatistics.bind(this)
    });
  }

  #normalizeRisk(input, context) {
    const now = this.clock();

    return {
      id: input.id || this.idGenerator(),
      name: input.name,
      description: input.description || "",
      tenantId: input.tenantId || context.tenantId || "default",
      scope: input.scope || "knowledge-layer",
      lifecycle: input.lifecycle || "draft",
      version: input.version || 1,

      policy: input.policy || null,
      rules: input.rules || [],
      domains: input.domains || [],
      categories: input.categories || [],

      classification: {
        domain: input.classification?.domain || "knowledge",
        category: input.classification?.category || "operational",
        taxonomy: input.classification?.taxonomy || [],
        severity: input.classification?.severity || "medium",
        probability: input.classification?.probability || "medium",
        impact: input.classification?.impact || "medium"
      },

      controls: input.controls || [],
      mitigation: input.mitigation || {},
      treatment: input.treatment || {},
      monitoring: input.monitoring || {},
      escalation: input.escalation || null,
      acceptance: input.acceptance || null,
      exceptions: input.exceptions || [],

      thresholds: {
        low: input.thresholds?.low ?? 25,
        medium: input.thresholds?.medium ?? 50,
        high: input.thresholds?.high ?? 75,
        critical: input.thresholds?.critical ?? 90
      },

      scoring: {
        inherentRisk: input.scoring?.inherentRisk ?? null,
        residualRisk: input.scoring?.residualRisk ?? null,
        indicators: input.scoring?.indicators || [],
        lastMeasuredAt: input.scoring?.lastMeasuredAt || null
      },

      audit: input.audit || [],
      metadata: {
        createdAt: input.metadata?.createdAt || now,
        updatedAt: input.metadata?.updatedAt || now,
        createdBy: input.metadata?.createdBy || context.actor || "system",
        updatedBy: input.metadata?.updatedBy || context.actor || "system",
        context: {
          executionContextId: context.executionContextId || null,
          decisionContextId: context.decisionContextId || null
        },
        ...(input.metadata || {})
      }
    };
  }

  #validateRisk(risk) {
    if (!risk.id) throw new Error("Risk id is required.");
    if (!risk.name) throw new Error("Risk name is required.");
    if (!risk.tenantId) throw new Error("Risk tenantId is required.");
    if (!risk.scope) throw new Error("Risk scope is required.");
    if (!risk.lifecycle) throw new Error("Risk lifecycle is required.");
    if (!Number.isInteger(risk.version) || risk.version < 1) {
      throw new Error("Risk version must be a positive integer.");
    }

    const allowedLifecycle = [
      "draft",
      "active",
      "validated",
      "accepted",
      "mitigated",
      "monitored",
      "escalated",
      "archived"
    ];

    if (!allowedLifecycle.includes(risk.lifecycle)) {
      throw new Error(`Invalid risk lifecycle: ${risk.lifecycle}`);
    }

    return true;
  }

  #requireRisk(riskId) {
    const risk = this.registry.get(riskId);

    if (!risk) {
      throw new Error(`Risk not found: ${riskId}`);
    }

    return risk;
  }

  #matchesFilter(risk, filter) {
    return Object.entries(filter).every(([key, value]) => {
      if (value === undefined || value === null) return true;

      if (key.includes(".")) {
        return this.#getNested(risk, key.split(".")) === value;
      }

      return risk[key] === value;
    });
  }

  #emit(type, payload, context) {
    if (!this.config.enableEvents) return;

    this.events.push({
      id: this.idGenerator(),
      type,
      timestamp: this.clock(),
      tenantId: payload.tenantId || context.tenantId || "default",
      payload: structuredClone(payload)
    });

    if (this.governanceHook) {
      this.governanceHook(type, payload, context);
    }
  }

  #audit(action, risk, context) {
    if (!this.config.enableAudit) return;

    const entry = {
      action,
      riskId: risk.id,
      tenantId: risk.tenantId,
      actor: context.actor || "system",
      timestamp: this.clock(),
      executionContextId: context.executionContextId || null,
      decisionContextId: context.decisionContextId || null
    };

    if (this.auditHook) {
      this.auditHook(entry);
    }
  }

  #countBy(items, key) {
    return items.reduce((acc, item) => {
      const value = item[key] || "undefined";
      acc[value] = (acc[value] || 0) + 1;
      return acc;
    }, {});
  }

  #countByNested(items, path) {
    return items.reduce((acc, item) => {
      const value = this.#getNested(item, path) || "undefined";
      acc[value] = (acc[value] || 0) + 1;
      return acc;
    }, {});
  }

  #getNested(source, path) {
    return path.reduce((cursor, key) => cursor?.[key], source);
  }
}