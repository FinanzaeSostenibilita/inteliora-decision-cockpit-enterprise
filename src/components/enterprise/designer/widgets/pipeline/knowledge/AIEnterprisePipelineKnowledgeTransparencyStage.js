/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Knowledge Pipeline
 * Knowledge Transparency Stage
 *
 * This module evaluates exclusively the declarative transparency posture
 * associated with Enterprise Knowledge definitions.
 *
 * Architectural properties:
 *
 * - knowledge-only
 * - immutable
 * - deterministic
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - side-effect free
 * - kernel-independent
 * - runtime-independent
 *
 * The stage does not:
 *
 * - access the Enterprise Kernel
 * - orchestrate pipeline stages
 * - execute automatically
 * - create automatic instances
 * - perform HTTP requests
 * - invoke AI systems or LLMs
 * - perform inference
 * - access runtime state
 * - access metrics, logs or traces
 * - use timestamps
 * - use random or non-deterministic values
 * - mutate the received declarative data
 */

const KNOWLEDGE_TRANSPARENCY_STAGE_ID =
  "AIEnterprisePipelineKnowledgeTransparencyStage";

const KNOWLEDGE_TRANSPARENCY_STAGE_TYPE = "enterprise-knowledge-transparency";

const KNOWLEDGE_TRANSPARENCY_REPORT_TYPE =
  "enterprise-knowledge-transparency-report";

const KNOWLEDGE_TRANSPARENCY_REPORT_VERSION = "1.0.0";

const KNOWLEDGE_TRANSPARENCY_STATUS = Object.freeze({
  SATISFIED: "satisfied",
  PARTIALLY_SATISFIED: "partially-satisfied",
  NOT_SATISFIED: "not-satisfied",
  NOT_DECLARED: "not-declared",
  NOT_APPLICABLE: "not-applicable",
});

const KNOWLEDGE_TRANSPARENCY_OUTCOME = Object.freeze({
  TRANSPARENT: "transparent",
  PARTIALLY_TRANSPARENT: "partially-transparent",
  NOT_TRANSPARENT: "not-transparent",
  UNDETERMINED: "undetermined",
});

const KNOWLEDGE_TRANSPARENCY_SEVERITY = Object.freeze({
  INFORMATIONAL: "informational",
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  CRITICAL: "critical",
});

const KNOWLEDGE_TRANSPARENCY_SOURCE = Object.freeze({
  METADATA: "metadata",
  CONFIGURATION: "configuration",
  POLICY: "policy",
});

const KNOWLEDGE_TRANSPARENCY_CATEGORIES = Object.freeze([
  "requirements",
  "classification",
  "ownership",
  "responsibility",
  "accountability",
  "authority",
  "policies",
  "standards",
  "frameworks",
  "controls",
  "principles",
  "objectives",
  "criteria",
  "scope",
  "context",
  "provenance",
  "lineage",
  "transformations",
  "dependencies",
  "relationships",
  "assumptions",
  "limitations",
  "constraints",
  "uncertainty",
  "confidence",
  "quality",
  "validity",
  "applicability",
  "stakeholders",
  "audiences",
  "disclosure",
  "visibility",
  "accessibility",
  "communication",
  "interpretation",
  "usage",
  "decision-rationale",
  "selection-rationale",
  "exclusion-rationale",
  "prioritization-rationale",
  "classification-rationale",
  "exceptions",
  "exemptions",
  "derogations",
  "traceability",
  "verifiability",
  "reviewability",
  "auditability",
  "transparency-by-design",
  "transparency-by-default",
  "declarative-protection",
  "preventive-controls",
  "protective-controls",
  "detective-controls",
  "corrective-controls",
  "measures",
  "states",
  "gaps",
]);

const KNOWLEDGE_TRANSPARENCY_REQUIREMENTS = Object.freeze([
  Object.freeze({
    id: "knowledge-transparency-requirements",
    category: "requirements",
    description:
      "Declarative Knowledge transparency requirements are identified.",
    paths: Object.freeze([
      "transparency.requirements",
      "knowledgeTransparency.requirements",
      "requirements.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-classification",
    category: "classification",
    description:
      "The declarative Knowledge transparency classification is defined.",
    paths: Object.freeze([
      "transparency.classification",
      "knowledgeTransparency.classification",
      "classification.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-categories",
    category: "classification",
    description:
      "The applicable declarative Knowledge transparency categories are defined.",
    paths: Object.freeze([
      "transparency.categories",
      "knowledgeTransparency.categories",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-types",
    category: "classification",
    description:
      "The applicable declarative Knowledge transparency types are defined.",
    paths: Object.freeze([
      "transparency.types",
      "knowledgeTransparency.types",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-domains",
    category: "scope",
    description:
      "The declarative Knowledge transparency domains are identified.",
    paths: Object.freeze([
      "transparency.domains",
      "transparency.areas",
      "knowledgeTransparency.domains",
      "knowledgeTransparency.areas",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-owner",
    category: "ownership",
    description:
      "Declarative ownership of Knowledge transparency is assigned.",
    paths: Object.freeze([
      "transparency.owner",
      "transparency.ownership",
      "knowledgeTransparency.owner",
      "knowledgeTransparency.ownership",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-responsibilities",
    category: "responsibility",
    description:
      "Declarative Knowledge transparency responsibilities are assigned.",
    paths: Object.freeze([
      "transparency.responsibilities",
      "knowledgeTransparency.responsibilities",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-accountability",
    category: "accountability",
    description:
      "Declarative accountability for Knowledge transparency is assigned.",
    paths: Object.freeze([
      "transparency.accountability",
      "knowledgeTransparency.accountability",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-authority",
    category: "authority",
    description:
      "Declarative authority for Knowledge transparency is identified.",
    paths: Object.freeze([
      "transparency.authority",
      "knowledgeTransparency.authority",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-policies",
    category: "policies",
    description:
      "Applicable declarative Knowledge transparency policies are identified.",
    paths: Object.freeze([
      "transparency.policies",
      "knowledgeTransparency.policies",
      "policies.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-standards",
    category: "standards",
    description:
      "Applicable declarative Knowledge transparency standards are identified.",
    paths: Object.freeze([
      "transparency.standards",
      "knowledgeTransparency.standards",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-frameworks",
    category: "frameworks",
    description:
      "Applicable declarative Knowledge transparency frameworks are identified.",
    paths: Object.freeze([
      "transparency.frameworks",
      "knowledgeTransparency.frameworks",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-controls",
    category: "controls",
    description:
      "Applicable declarative Knowledge transparency controls are identified.",
    paths: Object.freeze([
      "transparency.controls",
      "knowledgeTransparency.controls",
      "controls.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-principles",
    category: "principles",
    description:
      "Declarative Knowledge transparency principles are identified.",
    paths: Object.freeze([
      "transparency.principles",
      "knowledgeTransparency.principles",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-objectives",
    category: "objectives",
    description:
      "Declarative Knowledge transparency objectives are identified.",
    paths: Object.freeze([
      "transparency.objectives",
      "knowledgeTransparency.objectives",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-criteria",
    category: "criteria",
    description:
      "Declarative Knowledge transparency criteria are identified.",
    paths: Object.freeze([
      "transparency.criteria",
      "knowledgeTransparency.criteria",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-constraints",
    category: "constraints",
    description:
      "Declarative Knowledge transparency constraints are identified.",
    paths: Object.freeze([
      "transparency.constraints",
      "knowledgeTransparency.constraints",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-definition-description",
    category: "scope",
    description:
      "The declarative Knowledge definition is transparently described.",
    paths: Object.freeze([
      "description",
      "knowledge.description",
      "definition.description",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-purpose-description",
    category: "scope",
    description:
      "The declarative purpose of the Knowledge definition is transparently described.",
    paths: Object.freeze([
      "purpose",
      "knowledge.purpose",
      "definition.purpose",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-scope-description",
    category: "scope",
    description:
      "The declarative scope of the Knowledge definition is transparently described.",
    paths: Object.freeze([
      "scope",
      "knowledge.scope",
      "definition.scope",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-context-description",
    category: "context",
    description:
      "The declarative context of the Knowledge definition is transparently described.",
    paths: Object.freeze([
      "context",
      "knowledge.context",
      "definition.context",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-origin",
    category: "provenance",
    description:
      "The declarative origin of the Knowledge definition is identified.",
    paths: Object.freeze([
      "origin",
      "knowledge.origin",
      "provenance.origin",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-sources",
    category: "provenance",
    description:
      "The declarative sources of the Knowledge definition are identified.",
    paths: Object.freeze([
      "sources",
      "knowledge.sources",
      "provenance.sources",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-provenance",
    category: "provenance",
    description:
      "The declarative provenance of the Knowledge definition is available.",
    paths: Object.freeze([
      "provenance",
      "knowledge.provenance",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-lineage",
    category: "lineage",
    description:
      "The declarative lineage of the Knowledge definition is available.",
    paths: Object.freeze([
      "lineage",
      "knowledge.lineage",
      "provenance.lineage",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transformations",
    category: "transformations",
    description:
      "Declarative transformations applied to the Knowledge definition are identified.",
    paths: Object.freeze([
      "transformations",
      "knowledge.transformations",
      "lineage.transformations",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-dependencies",
    category: "dependencies",
    description:
      "Declarative dependencies of the Knowledge definition are identified.",
    paths: Object.freeze([
      "dependencies",
      "knowledge.dependencies",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-relationships",
    category: "relationships",
    description:
      "Declarative relationships of the Knowledge definition are identified.",
    paths: Object.freeze([
      "relationships",
      "knowledge.relationships",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-assumptions",
    category: "assumptions",
    description:
      "Declarative assumptions associated with the Knowledge definition are disclosed.",
    paths: Object.freeze([
      "assumptions",
      "knowledge.assumptions",
      "transparency.assumptions",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-limitations",
    category: "limitations",
    description:
      "Declarative limitations associated with the Knowledge definition are disclosed.",
    paths: Object.freeze([
      "limitations",
      "knowledge.limitations",
      "transparency.limitations",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-general-constraints",
    category: "constraints",
    description:
      "Declarative constraints associated with the Knowledge definition are disclosed.",
    paths: Object.freeze([
      "constraints",
      "knowledge.constraints",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-uncertainty",
    category: "uncertainty",
    description:
      "Declarative uncertainty associated with the Knowledge definition is disclosed.",
    paths: Object.freeze([
      "uncertainty",
      "knowledge.uncertainty",
      "quality.uncertainty",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-confidence",
    category: "confidence",
    description:
      "Declarative confidence associated with the Knowledge definition is disclosed.",
    paths: Object.freeze([
      "confidence",
      "knowledge.confidence",
      "quality.confidence",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-quality",
    category: "quality",
    description:
      "Declarative Knowledge quality information is disclosed.",
    paths: Object.freeze([
      "quality",
      "knowledge.quality",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-validity",
    category: "validity",
    description:
      "Declarative validity information for the Knowledge definition is disclosed.",
    paths: Object.freeze([
      "validity",
      "knowledge.validity",
      "quality.validity",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-applicability",
    category: "applicability",
    description:
      "Declarative applicability information for the Knowledge definition is disclosed.",
    paths: Object.freeze([
      "applicability",
      "knowledge.applicability",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-stakeholders",
    category: "stakeholders",
    description:
      "Relevant declarative Knowledge stakeholders are identified.",
    paths: Object.freeze([
      "stakeholders",
      "knowledge.stakeholders",
      "transparency.stakeholders",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-audiences",
    category: "audiences",
    description:
      "Relevant declarative Knowledge transparency audiences are identified.",
    paths: Object.freeze([
      "audiences",
      "transparency.audiences",
      "knowledgeTransparency.audiences",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-disclosure-requirements",
    category: "disclosure",
    description:
      "Declarative Knowledge disclosure requirements are identified.",
    paths: Object.freeze([
      "transparency.disclosureRequirements",
      "knowledgeTransparency.disclosureRequirements",
      "disclosure.requirements",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-disclosures",
    category: "disclosure",
    description:
      "Required declarative Knowledge disclosures are identified.",
    paths: Object.freeze([
      "transparency.disclosures",
      "knowledgeTransparency.disclosures",
      "disclosures",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-visibility",
    category: "visibility",
    description:
      "Declarative visibility rules for Knowledge information are identified.",
    paths: Object.freeze([
      "transparency.visibility",
      "knowledgeTransparency.visibility",
      "visibility",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-accessibility",
    category: "accessibility",
    description:
      "Declarative accessibility requirements for Knowledge transparency are identified.",
    paths: Object.freeze([
      "transparency.accessibility",
      "knowledgeTransparency.accessibility",
      "accessibility",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-communication",
    category: "communication",
    description:
      "Declarative Knowledge transparency communication requirements are identified.",
    paths: Object.freeze([
      "transparency.communication",
      "knowledgeTransparency.communication",
      "communication",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-interpretation-guidance",
    category: "interpretation",
    description:
      "Declarative interpretation guidance for Knowledge consumers is available.",
    paths: Object.freeze([
      "interpretation",
      "interpretationGuidance",
      "knowledge.interpretation",
      "transparency.interpretationGuidance",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-usage-guidance",
    category: "usage",
    description:
      "Declarative usage guidance for Knowledge consumers is available.",
    paths: Object.freeze([
      "usage",
      "usageGuidance",
      "knowledge.usage",
      "transparency.usageGuidance",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-consumer-guidance",
    category: "usage",
    description:
      "Declarative guidance specifically intended for Knowledge consumers is available.",
    paths: Object.freeze([
      "consumerGuidance",
      "knowledge.consumerGuidance",
      "transparency.consumerGuidance",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-decision-rationale",
    category: "decision-rationale",
    description:
      "Declarative rationales associated with Knowledge decisions are disclosed.",
    paths: Object.freeze([
      "rationale.decisions",
      "decisionRationale",
      "transparency.decisionRationale",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-selection-rationale",
    category: "selection-rationale",
    description:
      "Declarative rationales for Knowledge selections are disclosed.",
    paths: Object.freeze([
      "rationale.selections",
      "selectionRationale",
      "transparency.selectionRationale",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-exclusion-rationale",
    category: "exclusion-rationale",
    description:
      "Declarative rationales for Knowledge exclusions are disclosed.",
    paths: Object.freeze([
      "rationale.exclusions",
      "exclusionRationale",
      "transparency.exclusionRationale",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-prioritization-rationale",
    category: "prioritization-rationale",
    description:
      "Declarative rationales for Knowledge prioritizations are disclosed.",
    paths: Object.freeze([
      "rationale.prioritizations",
      "prioritizationRationale",
      "transparency.prioritizationRationale",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-classification-rationale",
    category: "classification-rationale",
    description:
      "Declarative rationales for Knowledge classifications are disclosed.",
    paths: Object.freeze([
      "rationale.classifications",
      "classificationRationale",
      "transparency.classificationRationale",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-exceptions",
    category: "exceptions",
    description:
      "Authorized declarative Knowledge transparency exceptions are disclosed.",
    paths: Object.freeze([
      "transparency.exceptions",
      "knowledgeTransparency.exceptions",
      "exceptions.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-exemptions",
    category: "exemptions",
    description:
      "Authorized declarative Knowledge transparency exemptions are disclosed.",
    paths: Object.freeze([
      "transparency.exemptions",
      "knowledgeTransparency.exemptions",
      "exemptions.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-derogations",
    category: "derogations",
    description:
      "Authorized declarative Knowledge transparency derogations are disclosed.",
    paths: Object.freeze([
      "transparency.derogations",
      "knowledgeTransparency.derogations",
      "derogations.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-traceability",
    category: "traceability",
    description:
      "Declarative Knowledge transparency information is traceable.",
    paths: Object.freeze([
      "transparency.traceability",
      "knowledgeTransparency.traceability",
      "traceability",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-verifiability",
    category: "verifiability",
    description:
      "Declarative Knowledge transparency information is verifiable.",
    paths: Object.freeze([
      "transparency.verifiability",
      "knowledgeTransparency.verifiability",
      "verifiability",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-reviewability",
    category: "reviewability",
    description:
      "Declarative Knowledge transparency information is reviewable.",
    paths: Object.freeze([
      "transparency.reviewability",
      "knowledgeTransparency.reviewability",
      "reviewability",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-auditability",
    category: "auditability",
    description:
      "Declarative Knowledge transparency information is auditable.",
    paths: Object.freeze([
      "transparency.auditability",
      "knowledgeTransparency.auditability",
      "auditability",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-by-design",
    category: "transparency-by-design",
    description:
      "Declarative Knowledge transparency-by-design requirements are defined.",
    paths: Object.freeze([
      "transparency.byDesign",
      "knowledgeTransparency.byDesign",
      "transparencyByDesign",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-by-default",
    category: "transparency-by-default",
    description:
      "Declarative Knowledge transparency-by-default requirements are defined.",
    paths: Object.freeze([
      "transparency.byDefault",
      "knowledgeTransparency.byDefault",
      "transparencyByDefault",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-metadata-protection",
    category: "declarative-protection",
    description:
      "Declarative protection requirements for transparency metadata are defined.",
    paths: Object.freeze([
      "transparency.protection.metadata",
      "knowledgeTransparency.protection.metadata",
      "protection.metadata",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-configuration-protection",
    category: "declarative-protection",
    description:
      "Declarative protection requirements for transparency configuration are defined.",
    paths: Object.freeze([
      "transparency.protection.configuration",
      "knowledgeTransparency.protection.configuration",
      "protection.configuration",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-policy-protection",
    category: "declarative-protection",
    description:
      "Declarative protection requirements for transparency policies are defined.",
    paths: Object.freeze([
      "transparency.protection.policy",
      "knowledgeTransparency.protection.policy",
      "protection.policy",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.HIGH,
  }),
  Object.freeze({
    id: "knowledge-transparency-preventive-controls",
    category: "preventive-controls",
    description:
      "Declarative preventive Knowledge transparency controls are identified.",
    paths: Object.freeze([
      "transparency.controls.preventive",
      "knowledgeTransparency.controls.preventive",
      "controls.preventive.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-protective-controls",
    category: "protective-controls",
    description:
      "Declarative protective Knowledge transparency controls are identified.",
    paths: Object.freeze([
      "transparency.controls.protective",
      "knowledgeTransparency.controls.protective",
      "controls.protective.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-detective-controls",
    category: "detective-controls",
    description:
      "Declarative detective Knowledge transparency controls are identified.",
    paths: Object.freeze([
      "transparency.controls.detective",
      "knowledgeTransparency.controls.detective",
      "controls.detective.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-corrective-controls",
    category: "corrective-controls",
    description:
      "Declarative corrective Knowledge transparency controls are identified.",
    paths: Object.freeze([
      "transparency.controls.corrective",
      "knowledgeTransparency.controls.corrective",
      "controls.corrective.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-measures",
    category: "measures",
    description:
      "Declarative Knowledge transparency measures are identified.",
    paths: Object.freeze([
      "transparency.measures",
      "knowledgeTransparency.measures",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
  Object.freeze({
    id: "knowledge-transparency-states",
    category: "states",
    description:
      "Declarative Knowledge transparency states are identified.",
    paths: Object.freeze([
      "transparency.states",
      "knowledgeTransparency.states",
      "states.transparency",
    ]),
    severity: KNOWLEDGE_TRANSPARENCY_SEVERITY.MEDIUM,
  }),
]);

const isPlainObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.getPrototypeOf(value) === Object.prototype;

const deepFreeze = (value) => {
  if (
    value === null ||
    value === undefined ||
    (typeof value !== "object" && typeof value !== "function") ||
    Object.isFrozen(value)
  ) {
    return value;
  }

  Reflect.ownKeys(value).forEach((key) => {
    deepFreeze(value[key]);
  });

  return Object.freeze(value);
};

const cloneDeclarativeValue = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => cloneDeclarativeValue(item));
  }

  if (isPlainObject(value)) {
    return Object.keys(value)
      .sort()
      .reduce((result, key) => {
        result[key] = cloneDeclarativeValue(value[key]);
        return result;
      }, {});
  }

  return value;
};

const normalizeDeclarativeObject = (value) => {
  if (!isPlainObject(value)) {
    return Object.freeze({});
  }

  return deepFreeze(cloneDeclarativeValue(value));
};

const hasDeclarativeValue = (value) => {
  if (value === null || value === undefined) {
    return false;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (isPlainObject(value)) {
    return Object.keys(value).length > 0;
  }

  if (typeof value === "boolean") {
    return true;
  }

  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  return false;
};

const readDeclarativePath = (source, path) => {
  if (!isPlainObject(source) || typeof path !== "string" || path.length === 0) {
    return undefined;
  }

  return path.split(".").reduce((current, segment) => {
    if (
      current === null ||
      current === undefined ||
      (typeof current !== "object" && typeof current !== "function") ||
      !Object.prototype.hasOwnProperty.call(current, segment)
    ) {
      return undefined;
    }

    return current[segment];
  }, source);
};

const resolveRequirementDeclaration = ({
  metadata,
  configuration,
  policy,
  paths,
}) => {
  const sources = Object.freeze([
    Object.freeze({
      name: KNOWLEDGE_TRANSPARENCY_SOURCE.METADATA,
      value: metadata,
    }),
    Object.freeze({
      name: KNOWLEDGE_TRANSPARENCY_SOURCE.CONFIGURATION,
      value: configuration,
    }),
    Object.freeze({
      name: KNOWLEDGE_TRANSPARENCY_SOURCE.POLICY,
      value: policy,
    }),
  ]);

  for (const source of sources) {
    for (const path of paths) {
      const value = readDeclarativePath(source.value, path);

      if (hasDeclarativeValue(value)) {
        return deepFreeze({
          declared: true,
          source: source.name,
          path,
          value: cloneDeclarativeValue(value),
        });
      }
    }
  }

  return deepFreeze({
    declared: false,
    source: null,
    path: null,
    value: null,
  });
};

const resolveExplicitApplicability = ({
  metadata,
  configuration,
  policy,
  requirementId,
}) => {
  const applicabilityPaths = Object.freeze([
    `transparency.applicability.${requirementId}`,
    `knowledgeTransparency.applicability.${requirementId}`,
    `applicability.transparency.${requirementId}`,
  ]);

  const sources = Object.freeze([metadata, configuration, policy]);

  for (const source of sources) {
    for (const path of applicabilityPaths) {
      const value = readDeclarativePath(source, path);

      if (value === false || value === "not-applicable") {
        return false;
      }

      if (value === true || value === "applicable") {
        return true;
      }
    }
  }

  return null;
};

const evaluateRequirementStatus = ({
  declaration,
  explicitApplicability,
}) => {
  if (explicitApplicability === false) {
    return KNOWLEDGE_TRANSPARENCY_STATUS.NOT_APPLICABLE;
  }

  if (!declaration.declared) {
    return KNOWLEDGE_TRANSPARENCY_STATUS.NOT_DECLARED;
  }

  const value = declaration.value;

  if (typeof value === "boolean") {
    return value
      ? KNOWLEDGE_TRANSPARENCY_STATUS.SATISFIED
      : KNOWLEDGE_TRANSPARENCY_STATUS.NOT_SATISFIED;
  }

  if (typeof value === "string") {
    const normalizedValue = value.trim().toLowerCase();

    if (
      [
        "satisfied",
        "compliant",
        "complete",
        "defined",
        "enabled",
        "active",
        "approved",
        "transparent",
        "implemented",
        "available",
        "yes",
      ].includes(normalizedValue)
    ) {
      return KNOWLEDGE_TRANSPARENCY_STATUS.SATISFIED;
    }

    if (
      [
        "partial",
        "partially-satisfied",
        "partially-transparent",
        "incomplete",
        "planned",
        "draft",
        "limited",
      ].includes(normalizedValue)
    ) {
      return KNOWLEDGE_TRANSPARENCY_STATUS.PARTIALLY_SATISFIED;
    }

    if (
      [
        "not-satisfied",
        "non-compliant",
        "missing",
        "disabled",
        "inactive",
        "rejected",
        "not-transparent",
        "unavailable",
        "no",
      ].includes(normalizedValue)
    ) {
      return KNOWLEDGE_TRANSPARENCY_STATUS.NOT_SATISFIED;
    }

    if (normalizedValue === "not-applicable") {
      return KNOWLEDGE_TRANSPARENCY_STATUS.NOT_APPLICABLE;
    }

    return KNOWLEDGE_TRANSPARENCY_STATUS.SATISFIED;
  }

  if (Array.isArray(value)) {
    return value.length > 0
      ? KNOWLEDGE_TRANSPARENCY_STATUS.SATISFIED
      : KNOWLEDGE_TRANSPARENCY_STATUS.NOT_SATISFIED;
  }

  if (isPlainObject(value)) {
    if (value.applicable === false || value.status === "not-applicable") {
      return KNOWLEDGE_TRANSPARENCY_STATUS.NOT_APPLICABLE;
    }

    if (
      value.satisfied === false ||
      value.compliant === false ||
      value.transparent === false ||
      value.status === "not-satisfied" ||
      value.status === "not-transparent"
    ) {
      return KNOWLEDGE_TRANSPARENCY_STATUS.NOT_SATISFIED;
    }

    if (
      value.status === "partial" ||
      value.status === "partially-satisfied" ||
      value.status === "partially-transparent"
    ) {
      return KNOWLEDGE_TRANSPARENCY_STATUS.PARTIALLY_SATISFIED;
    }

    return Object.keys(value).length > 0
      ? KNOWLEDGE_TRANSPARENCY_STATUS.SATISFIED
      : KNOWLEDGE_TRANSPARENCY_STATUS.NOT_SATISFIED;
  }

  return KNOWLEDGE_TRANSPARENCY_STATUS.SATISFIED;
};

const createFinding = ({
  requirement,
  status,
  declaration,
}) =>
  deepFreeze({
    id: requirement.id,
    category: requirement.category,
    description: requirement.description,
    severity: requirement.severity,
    status,
    declared: declaration.declared,
    declarationSource: declaration.source,
    declarationPath: declaration.path,
    declarationValue: declaration.value,
  });

const createGap = (finding) => {
  if (
    finding.status === KNOWLEDGE_TRANSPARENCY_STATUS.SATISFIED ||
    finding.status === KNOWLEDGE_TRANSPARENCY_STATUS.NOT_APPLICABLE
  ) {
    return null;
  }

  const gapType =
    finding.status === KNOWLEDGE_TRANSPARENCY_STATUS.NOT_DECLARED
      ? "missing-declaration"
      : finding.status ===
          KNOWLEDGE_TRANSPARENCY_STATUS.PARTIALLY_SATISFIED
        ? "partial-declaration"
        : "unsatisfied-declaration";

  return deepFreeze({
    id: `${finding.id}-gap`,
    requirementId: finding.id,
    category: finding.category,
    type: gapType,
    severity: finding.severity,
    description: finding.description,
  });
};

const calculateSummary = (findings) => {
  const initialSummary = {
    total: findings.length,
    applicable: 0,
    satisfied: 0,
    partiallySatisfied: 0,
    notSatisfied: 0,
    notDeclared: 0,
    notApplicable: 0,
  };

  const summary = findings.reduce((result, finding) => {
    if (finding.status !== KNOWLEDGE_TRANSPARENCY_STATUS.NOT_APPLICABLE) {
      result.applicable += 1;
    }

    switch (finding.status) {
      case KNOWLEDGE_TRANSPARENCY_STATUS.SATISFIED:
        result.satisfied += 1;
        break;

      case KNOWLEDGE_TRANSPARENCY_STATUS.PARTIALLY_SATISFIED:
        result.partiallySatisfied += 1;
        break;

      case KNOWLEDGE_TRANSPARENCY_STATUS.NOT_SATISFIED:
        result.notSatisfied += 1;
        break;

      case KNOWLEDGE_TRANSPARENCY_STATUS.NOT_DECLARED:
        result.notDeclared += 1;
        break;

      case KNOWLEDGE_TRANSPARENCY_STATUS.NOT_APPLICABLE:
        result.notApplicable += 1;
        break;

      default:
        break;
    }

    return result;
  }, initialSummary);

  return deepFreeze(summary);
};

const calculateCategorySummary = (findings) =>
  deepFreeze(
    KNOWLEDGE_TRANSPARENCY_CATEGORIES.map((category) => {
      const categoryFindings = findings.filter(
        (finding) => finding.category === category,
      );

      return deepFreeze({
        category,
        ...calculateSummary(categoryFindings),
      });
    }).filter((categorySummary) => categorySummary.total > 0),
  );

const determineOutcome = (summary) => {
  if (summary.applicable === 0) {
    return KNOWLEDGE_TRANSPARENCY_OUTCOME.UNDETERMINED;
  }

  if (
    summary.notSatisfied > 0 ||
    summary.notDeclared > 0
  ) {
    return summary.satisfied === 0 &&
      summary.partiallySatisfied === 0
      ? KNOWLEDGE_TRANSPARENCY_OUTCOME.NOT_TRANSPARENT
      : KNOWLEDGE_TRANSPARENCY_OUTCOME.PARTIALLY_TRANSPARENT;
  }

  if (summary.partiallySatisfied > 0) {
    return KNOWLEDGE_TRANSPARENCY_OUTCOME.PARTIALLY_TRANSPARENT;
  }

  return KNOWLEDGE_TRANSPARENCY_OUTCOME.TRANSPARENT;
};

const createSourceSummary = ({
  metadata,
  configuration,
  policy,
  findings,
}) =>
  deepFreeze({
    metadata: {
      provided: Object.keys(metadata).length > 0,
      declarations: findings.filter(
        (finding) =>
          finding.declarationSource ===
          KNOWLEDGE_TRANSPARENCY_SOURCE.METADATA,
      ).length,
    },
    configuration: {
      provided: Object.keys(configuration).length > 0,
      declarations: findings.filter(
        (finding) =>
          finding.declarationSource ===
          KNOWLEDGE_TRANSPARENCY_SOURCE.CONFIGURATION,
      ).length,
    },
    policy: {
      provided: Object.keys(policy).length > 0,
      declarations: findings.filter(
        (finding) =>
          finding.declarationSource ===
          KNOWLEDGE_TRANSPARENCY_SOURCE.POLICY,
      ).length,
    },
  });

export class AIEnterprisePipelineKnowledgeTransparencyStage {
  static get stageId() {
    return KNOWLEDGE_TRANSPARENCY_STAGE_ID;
  }

  static get stageType() {
    return KNOWLEDGE_TRANSPARENCY_STAGE_TYPE;
  }

  static get reportType() {
    return KNOWLEDGE_TRANSPARENCY_REPORT_TYPE;
  }

  static get reportVersion() {
    return KNOWLEDGE_TRANSPARENCY_REPORT_VERSION;
  }

  static get requirements() {
    return KNOWLEDGE_TRANSPARENCY_REQUIREMENTS;
  }

  static get categories() {
    return KNOWLEDGE_TRANSPARENCY_CATEGORIES;
  }

  constructor(options = {}) {
    const normalizedOptions = normalizeDeclarativeObject(options);

    this.options = deepFreeze({
      stageId:
        typeof normalizedOptions.stageId === "string" &&
        normalizedOptions.stageId.trim().length > 0
          ? normalizedOptions.stageId.trim()
          : KNOWLEDGE_TRANSPARENCY_STAGE_ID,
      stageType:
        typeof normalizedOptions.stageType === "string" &&
        normalizedOptions.stageType.trim().length > 0
          ? normalizedOptions.stageType.trim()
          : KNOWLEDGE_TRANSPARENCY_STAGE_TYPE,
      reportType:
        typeof normalizedOptions.reportType === "string" &&
        normalizedOptions.reportType.trim().length > 0
          ? normalizedOptions.reportType.trim()
          : KNOWLEDGE_TRANSPARENCY_REPORT_TYPE,
      reportVersion:
        typeof normalizedOptions.reportVersion === "string" &&
        normalizedOptions.reportVersion.trim().length > 0
          ? normalizedOptions.reportVersion.trim()
          : KNOWLEDGE_TRANSPARENCY_REPORT_VERSION,
    });

    Object.freeze(this);
  }

  evaluate(input = {}) {
    const normalizedInput = isPlainObject(input) ? input : {};

    const metadata = normalizeDeclarativeObject(normalizedInput.metadata);
    const configuration = normalizeDeclarativeObject(
      normalizedInput.configuration,
    );
    const policy = normalizeDeclarativeObject(normalizedInput.policy);

    const findings = deepFreeze(
      KNOWLEDGE_TRANSPARENCY_REQUIREMENTS.map((requirement) => {
        const declaration = resolveRequirementDeclaration({
          metadata,
          configuration,
          policy,
          paths: requirement.paths,
        });

        const explicitApplicability = resolveExplicitApplicability({
          metadata,
          configuration,
          policy,
          requirementId: requirement.id,
        });

        const status = evaluateRequirementStatus({
          declaration,
          explicitApplicability,
        });

        return createFinding({
          requirement,
          status,
          declaration,
        });
      }),
    );

    const gaps = deepFreeze(
      findings
        .map((finding) => createGap(finding))
        .filter((gap) => gap !== null),
    );

    const summary = calculateSummary(findings);
    const categorySummary = calculateCategorySummary(findings);
    const outcome = determineOutcome(summary);

    return deepFreeze({
      reportType: this.options.reportType,
      reportVersion: this.options.reportVersion,
      stage: {
        id: this.options.stageId,
        type: this.options.stageType,
        domain: "knowledge",
        capability: "transparency",
      },
      evaluation: {
        scope: "declarative-knowledge-transparency",
        outcome,
        deterministic: true,
        immutable: true,
        sideEffectFree: true,
        sources: createSourceSummary({
          metadata,
          configuration,
          policy,
          findings,
        }),
        summary,
        categorySummary,
        findings,
        gaps,
      },
    });
  }
}