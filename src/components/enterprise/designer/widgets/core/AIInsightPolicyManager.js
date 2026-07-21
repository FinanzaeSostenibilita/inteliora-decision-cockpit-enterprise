/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * AI Insight Layer - AIInsightPolicyManager
 *
 * Enterprise Policy Manager for AI Insight governance.
 */

export class AIInsightPolicyManager {
  constructor(options = {}) {
    this.policies = new Map();
    this.versions = new Map();
    this.templates = new Map();
    this.auditLog = [];
    this.config = Object.freeze({
      strictValidation: options.strictValidation ?? true,
      enableAudit: options.enableAudit ?? true,
      defaultTenant: options.defaultTenant ?? "global",
      maxVersionsPerPolicy: options.maxVersionsPerPolicy ?? 50
    });

    this.categories = new Set([
      "rbac",
      "abac",
      "tenant",
      "organization",
      "workspace",
      "environment",
      "execution",
      "resource",
      "rate-limit",
      "quota",
      "retry",
      "timeout",
      "fallback",
      "approval",
      "governance",
      "compliance",
      "security",
      "privacy",
      "audit",
      "explainability",
      "ai-safety",
      "responsible-ai",
      "data-usage",
      "prompt",
      "llm",
      "provider-selection",
      "cost-control",
      "cache",
      "logging",
      "monitoring",
      "alert",
      "notification",
      "scheduling",
      "trigger",
      "dependency",
      "extension"
    ]);

    this.lifecycleStates = new Set([
      "draft",
      "validated",
      "published",
      "deprecated",
      "archived"
    ]);
  }

  createPolicy(definition) {
    const policy = this.#normalizePolicy(definition);
    this.#assertValidPolicy(policy);

    if (this.policies.has(policy.id)) {
      throw new Error(`Policy already exists: ${policy.id}`);
    }

    this.policies.set(policy.id, Object.freeze(policy));
    this.#registerVersion(policy);
    this.#audit("POLICY_CREATED", policy.id, policy);

    return policy;
  }

  updatePolicy(policyId, patch = {}) {
    const current = this.#requirePolicy(policyId);

    if (current.lifecycle === "archived") {
      throw new Error(`Archived policy cannot be updated: ${policyId}`);
    }

    const updated = this.#normalizePolicy({
      ...current,
      ...patch,
      id: current.id,
      version: this.#nextVersion(current.version),
      updatedAt: new Date().toISOString()
    });

    this.#assertValidPolicy(updated);
    this.policies.set(policyId, Object.freeze(updated));
    this.#registerVersion(updated);
    this.#audit("POLICY_UPDATED", policyId, updated);

    return updated;
  }

  publishPolicy(policyId) {
    return this.#transition(policyId, "published", "POLICY_PUBLISHED");
  }

  deprecatePolicy(policyId, reason = "Policy deprecated") {
    return this.updatePolicy(policyId, {
      lifecycle: "deprecated",
      deprecation: {
        reason,
        deprecatedAt: new Date().toISOString()
      }
    });
  }

  archivePolicy(policyId) {
    return this.#transition(policyId, "archived", "POLICY_ARCHIVED");
  }

  validatePolicy(policyId) {
    const policy = this.#requirePolicy(policyId);
    this.#assertValidPolicy(policy);
    this.#audit("POLICY_VALIDATED", policyId, policy);
    return true;
  }

  compilePolicy(policyId) {
    const policy = this.#requirePolicy(policyId);

    const compiled = Object.freeze({
      id: policy.id,
      version: policy.version,
      category: policy.category,
      tenantId: policy.tenantId,
      priority: policy.priority,
      lifecycle: policy.lifecycle,
      conditions: this.#compileConditions(policy.conditions),
      effects: this.#compileEffects(policy.effects),
      metadata: policy.metadata,
      compiledAt: new Date().toISOString()
    });

    this.#audit("POLICY_COMPILED", policyId, compiled);
    return compiled;
  }

  optimizePolicy(policyId) {
    const policy = this.#requirePolicy(policyId);

    const optimized = {
      ...policy,
      conditions: this.#deduplicate(policy.conditions),
      effects: this.#deduplicate(policy.effects),
      metadata: {
        ...policy.metadata,
        optimized: true,
        optimizedAt: new Date().toISOString()
      }
    };

    return this.updatePolicy(policyId, optimized);
  }

  clonePolicy(policyId, overrides = {}) {
    const source = this.#requirePolicy(policyId);

    return this.createPolicy({
      ...source,
      ...overrides,
      id: overrides.id ?? `${source.id}.clone.${Date.now()}`,
      name: overrides.name ?? `${source.name} Clone`,
      version: "1.0.0",
      lifecycle: "draft",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }

  registerTemplate(template) {
    if (!template?.id || !template?.definition) {
      throw new Error("Invalid policy template");
    }

    this.templates.set(template.id, Object.freeze({
      ...template,
      createdAt: template.createdAt ?? new Date().toISOString()
    }));

    this.#audit("POLICY_TEMPLATE_REGISTERED", template.id, template);
    return template;
  }

  createFromTemplate(templateId, overrides = {}) {
    const template = this.templates.get(templateId);

    if (!template) {
      throw new Error(`Policy template not found: ${templateId}`);
    }

    return this.createPolicy({
      ...template.definition,
      ...overrides
    });
  }

  getPolicy(policyId) {
    return this.policies.get(policyId) ?? null;
  }

  listPolicies(filters = {}) {
    return Array.from(this.policies.values()).filter(policy => {
      if (filters.tenantId && policy.tenantId !== filters.tenantId) return false;
      if (filters.category && policy.category !== filters.category) return false;
      if (filters.lifecycle && policy.lifecycle !== filters.lifecycle) return false;
      if (filters.owner && policy.owner !== filters.owner) return false;
      if (filters.environment && policy.environment !== filters.environment) return false;
      return true;
    });
  }

  searchPolicies(query) {
    const q = String(query ?? "").toLowerCase();

    return Array.from(this.policies.values()).filter(policy =>
      policy.id.toLowerCase().includes(q) ||
      policy.name.toLowerCase().includes(q) ||
      policy.description.toLowerCase().includes(q) ||
      policy.category.toLowerCase().includes(q) ||
      policy.tags.some(tag => tag.toLowerCase().includes(q))
    );
  }

  getPolicyVersions(policyId) {
    return this.versions.get(policyId) ?? [];
  }

  exportPolicies(filters = {}) {
    return JSON.stringify({
      exportedAt: new Date().toISOString(),
      policies: this.listPolicies(filters),
      templates: Array.from(this.templates.values())
    });
  }

  importPolicies(serializedPayload) {
    const payload = JSON.parse(serializedPayload);

    if (!Array.isArray(payload.policies)) {
      throw new Error("Invalid policy import payload");
    }

    const imported = [];

    for (const policy of payload.policies) {
      const normalized = this.#normalizePolicy(policy);
      this.#assertValidPolicy(normalized);
      this.policies.set(normalized.id, Object.freeze(normalized));
      this.#registerVersion(normalized);
      imported.push(normalized);
    }

    if (Array.isArray(payload.templates)) {
      for (const template of payload.templates) {
        this.registerTemplate(template);
      }
    }

    this.#audit("POLICIES_IMPORTED", "bulk", { count: imported.length });
    return imported;
  }

  getAuditLog() {
    return [...this.auditLog];
  }

  getDocumentation(policyId) {
    const policy = this.#requirePolicy(policyId);

    return Object.freeze({
      id: policy.id,
      name: policy.name,
      description: policy.description,
      category: policy.category,
      version: policy.version,
      lifecycle: policy.lifecycle,
      owner: policy.owner,
      permissions: policy.permissions,
      conditions: policy.conditions,
      effects: policy.effects,
      metadata: policy.metadata
    });
  }

  registerExtension(extension) {
    if (!extension?.name || typeof extension.apply !== "function") {
      throw new Error("Invalid policy extension");
    }

    this.#audit("POLICY_EXTENSION_REGISTERED", extension.name, {
      name: extension.name,
      version: extension.version ?? "1.0.0"
    });

    return Object.freeze(extension);
  }

  #normalizePolicy(input) {
    const now = new Date().toISOString();

    return {
      id: String(input.id),
      name: String(input.name ?? input.id),
      description: String(input.description ?? ""),
      category: input.category ?? "governance",
      version: input.version ?? "1.0.0",
      lifecycle: input.lifecycle ?? "draft",
      tenantId: input.tenantId ?? this.config.defaultTenant,
      organizationId: input.organizationId ?? null,
      workspaceId: input.workspaceId ?? null,
      environment: input.environment ?? "all",
      owner: input.owner ?? "system",
      roles: Array.isArray(input.roles) ? input.roles : [],
      permissions: Array.isArray(input.permissions) ? input.permissions : [],
      priority: Number.isFinite(input.priority) ? input.priority : 100,
      conditions: Array.isArray(input.conditions) ? input.conditions : [],
      effects: Array.isArray(input.effects) ? input.effects : [],
      constraints: input.constraints ?? {},
      metadata: input.metadata ?? {},
      analyticsMetadata: input.analyticsMetadata ?? {},
      auditMetadata: input.auditMetadata ?? {},
      tags: Array.isArray(input.tags) ? input.tags : [],
      createdAt: input.createdAt ?? now,
      updatedAt: input.updatedAt ?? now
    };
  }

  #assertValidPolicy(policy) {
    if (!policy.id || policy.id === "undefined") {
      throw new Error("Policy id is required");
    }

    if (!this.categories.has(policy.category)) {
      throw new Error(`Unsupported policy category: ${policy.category}`);
    }

    if (!this.lifecycleStates.has(policy.lifecycle)) {
      throw new Error(`Unsupported policy lifecycle: ${policy.lifecycle}`);
    }

    if (!Array.isArray(policy.conditions)) {
      throw new Error("Policy conditions must be an array");
    }

    if (!Array.isArray(policy.effects)) {
      throw new Error("Policy effects must be an array");
    }

    if (!Number.isFinite(policy.priority)) {
      throw new Error("Policy priority must be numeric");
    }

    return true;
  }

  #requirePolicy(policyId) {
    const policy = this.policies.get(policyId);

    if (!policy) {
      throw new Error(`Policy not found: ${policyId}`);
    }

    return policy;
  }

  #transition(policyId, lifecycle, event) {
    const updated = this.updatePolicy(policyId, { lifecycle });
    this.#audit(event, policyId, updated);
    return updated;
  }

  #registerVersion(policy) {
    const list = this.versions.get(policy.id) ?? [];
    list.push(policy);

    if (list.length > this.config.maxVersionsPerPolicy) {
      list.shift();
    }

    this.versions.set(policy.id, list);
  }

  #nextVersion(version) {
    const parts = String(version).split(".").map(Number);
    const major = Number.isFinite(parts[0]) ? parts[0] : 1;
    const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
    const patch = Number.isFinite(parts[2]) ? parts[2] + 1 : 1;
    return `${major}.${minor}.${patch}`;
  }

  #compileConditions(conditions) {
    return conditions.map((condition, index) => Object.freeze({
      index,
      type: condition.type ?? "generic",
      operator: condition.operator ?? "exists",
      field: condition.field ?? null,
      value: condition.value ?? null,
      scope: condition.scope ?? "runtime"
    }));
  }

  #compileEffects(effects) {
    return effects.map((effect, index) => Object.freeze({
      index,
      type: effect.type ?? "allow",
      action: effect.action ?? "none",
      target: effect.target ?? "ai-insight-layer",
      parameters: effect.parameters ?? {}
    }));
  }

  #deduplicate(items) {
    const seen = new Set();

    return items.filter(item => {
      const key = JSON.stringify(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  #audit(event, entityId, payload) {
    if (!this.config.enableAudit) return;

    this.auditLog.push(Object.freeze({
      event,
      entityId,
      timestamp: new Date().toISOString(),
      payload
    }));
  }
}

export default AIInsightPolicyManager;