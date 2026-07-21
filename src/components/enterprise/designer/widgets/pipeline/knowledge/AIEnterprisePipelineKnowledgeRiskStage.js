/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 *
 * Enterprise Knowledge Pipeline
 * Knowledge Risk Stage
 *
 * This stage performs a deterministic and exclusively declarative assessment
 * of the Knowledge risks represented through metadata, configuration and policy.
 *
 * Architectural constraints:
 * - knowledge-only
 * - immutable
 * - deterministic
 * - metadata-driven
 * - configuration-driven
 * - policy-driven
 * - side-effect free
 * - kernel-independent
 * - runtime-independent
 */

export class AIEnterprisePipelineKnowledgeRiskStage {
  static STAGE_ID = "enterprise.pipeline.knowledge.risk";

  static STAGE_NAME = "AIEnterprisePipelineKnowledgeRiskStage";

  static STAGE_DOMAIN = "knowledge";

  static STAGE_TYPE = "risk";

  static STAGE_VERSION = "1.0.0";

  static REPORT_TYPE = "EnterpriseKnowledgeRiskReport";

  static RISK_REQUIREMENTS = Object.freeze([
    Object.freeze({
      id: "knowledge-risk-identification",
      label: "Knowledge risk identification",
      aliases: Object.freeze([
        "riskIdentification",
        "riskIdentifications",
        "identifiedRisks",
        "knowledgeRisks",
        "risks"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-classification",
      label: "Knowledge risk classification",
      aliases: Object.freeze([
        "riskClassification",
        "riskClassifications",
        "riskClasses"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-categories",
      label: "Knowledge risk categories",
      aliases: Object.freeze([
        "riskCategory",
        "riskCategories"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-types",
      label: "Knowledge risk types",
      aliases: Object.freeze([
        "riskType",
        "riskTypes",
        "riskTypology",
        "riskTypologies"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-scopes",
      label: "Knowledge risk scopes",
      aliases: Object.freeze([
        "riskScope",
        "riskScopes",
        "riskDomain",
        "riskDomains"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-sources",
      label: "Knowledge risk sources",
      aliases: Object.freeze([
        "riskSource",
        "riskSources"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-causes",
      label: "Knowledge risk causes",
      aliases: Object.freeze([
        "riskCause",
        "riskCauses",
        "rootCause",
        "rootCauses"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-events",
      label: "Knowledge risk events",
      aliases: Object.freeze([
        "riskEvent",
        "riskEvents"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-consequences",
      label: "Declared risk consequences",
      aliases: Object.freeze([
        "consequence",
        "consequences",
        "declaredConsequences",
        "riskConsequences"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-impacts",
      label: "Declared risk impacts",
      aliases: Object.freeze([
        "impact",
        "impacts",
        "declaredImpacts",
        "riskImpacts"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-probabilities",
      label: "Declared risk probabilities",
      aliases: Object.freeze([
        "probability",
        "probabilities",
        "likelihood",
        "likelihoods",
        "declaredProbabilities"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-levels",
      label: "Knowledge risk levels",
      aliases: Object.freeze([
        "riskLevel",
        "riskLevels",
        "level",
        "levels"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-criticalities",
      label: "Declared risk criticalities",
      aliases: Object.freeze([
        "criticality",
        "criticalities",
        "declaredCriticalities"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-severities",
      label: "Declared risk severities",
      aliases: Object.freeze([
        "severity",
        "severities",
        "declaredSeverities"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-priorities",
      label: "Knowledge risk priorities",
      aliases: Object.freeze([
        "riskPriority",
        "riskPriorities",
        "priority",
        "priorities"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-tolerance",
      label: "Knowledge risk tolerance",
      aliases: Object.freeze([
        "riskTolerance",
        "riskTolerances",
        "tolerance",
        "tolerances"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-appetite",
      label: "Knowledge risk appetite",
      aliases: Object.freeze([
        "riskAppetite",
        "riskAppetites",
        "appetite",
        "appetites"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-thresholds",
      label: "Knowledge risk thresholds",
      aliases: Object.freeze([
        "riskThreshold",
        "riskThresholds",
        "threshold",
        "thresholds"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-acceptance-criteria",
      label: "Knowledge risk acceptance criteria",
      aliases: Object.freeze([
        "acceptanceCriterion",
        "acceptanceCriteria",
        "riskAcceptanceCriterion",
        "riskAcceptanceCriteria"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-ownership",
      label: "Knowledge risk ownership",
      aliases: Object.freeze([
        "riskOwner",
        "riskOwners",
        "riskOwnership",
        "ownership"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-responsibility",
      label: "Knowledge risk responsibility",
      aliases: Object.freeze([
        "riskResponsibility",
        "riskResponsibilities",
        "responsibility",
        "responsibilities"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-accountability",
      label: "Knowledge risk accountability",
      aliases: Object.freeze([
        "riskAccountability",
        "riskAccountabilities",
        "accountability"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-authority",
      label: "Knowledge risk authority",
      aliases: Object.freeze([
        "riskAuthority",
        "riskAuthorities",
        "authority",
        "authorities"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-controls",
      label: "Knowledge risk controls",
      aliases: Object.freeze([
        "riskControl",
        "riskControls",
        "control",
        "controls"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-mitigation-measures",
      label: "Knowledge risk mitigation measures",
      aliases: Object.freeze([
        "mitigationMeasure",
        "mitigationMeasures",
        "riskMitigation",
        "riskMitigations",
        "mitigation",
        "mitigations"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-treatment-strategies",
      label: "Knowledge risk treatment strategies",
      aliases: Object.freeze([
        "treatmentStrategy",
        "treatmentStrategies",
        "riskTreatment",
        "riskTreatments"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-corrective-actions",
      label: "Declared corrective actions",
      aliases: Object.freeze([
        "correctiveAction",
        "correctiveActions",
        "declaredCorrectiveActions"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-preventive-actions",
      label: "Declared preventive actions",
      aliases: Object.freeze([
        "preventiveAction",
        "preventiveActions",
        "declaredPreventiveActions"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-residual-risks",
      label: "Residual Knowledge risks",
      aliases: Object.freeze([
        "residualRisk",
        "residualRisks"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-inherent-risks",
      label: "Inherent Knowledge risks",
      aliases: Object.freeze([
        "inherentRisk",
        "inherentRisks"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-accepted-risks",
      label: "Accepted Knowledge risks",
      aliases: Object.freeze([
        "acceptedRisk",
        "acceptedRisks"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-transferred-risks",
      label: "Transferred Knowledge risks",
      aliases: Object.freeze([
        "transferredRisk",
        "transferredRisks"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-avoided-risks",
      label: "Avoided Knowledge risks",
      aliases: Object.freeze([
        "avoidedRisk",
        "avoidedRisks"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-mitigated-risks",
      label: "Mitigated Knowledge risks",
      aliases: Object.freeze([
        "mitigatedRisk",
        "mitigatedRisks"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-dependencies",
      label: "Knowledge risk dependencies",
      aliases: Object.freeze([
        "riskDependency",
        "riskDependencies",
        "dependencies"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-conflicts",
      label: "Knowledge risk conflicts",
      aliases: Object.freeze([
        "riskConflict",
        "riskConflicts",
        "conflicts"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-authorized-exceptions",
      label: "Authorized Knowledge risk exceptions",
      aliases: Object.freeze([
        "authorizedException",
        "authorizedExceptions",
        "riskException",
        "riskExceptions"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-authorized-exemptions",
      label: "Authorized Knowledge risk exemptions",
      aliases: Object.freeze([
        "authorizedExemption",
        "authorizedExemptions",
        "riskExemption",
        "riskExemptions"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-authorized-derogations",
      label: "Authorized Knowledge risk derogations",
      aliases: Object.freeze([
        "authorizedDerogation",
        "authorizedDerogations",
        "riskDerogation",
        "riskDerogations",
        "waiver",
        "waivers"
      ])
    }),
    Object.freeze({
      id: "knowledge-risk-statuses",
      label: "Knowledge risk statuses",
      aliases: Object.freeze([
        "riskStatus",
        "riskStatuses",
        "status",
        "statuses"
      ])
    })
  ]);

  static GAP_REQUIREMENTS = Object.freeze([
    Object.freeze({
      id: "missing-risks",
      label: "Missing Knowledge risks",
      aliases: Object.freeze([
        "missingRisk",
        "missingRisks",
        "unidentifiedRisk",
        "unidentifiedRisks"
      ])
    }),
    Object.freeze({
      id: "missing-controls",
      label: "Missing Knowledge risk controls",
      aliases: Object.freeze([
        "missingControl",
        "missingControls"
      ])
    }),
    Object.freeze({
      id: "missing-mitigations",
      label: "Missing Knowledge risk mitigations",
      aliases: Object.freeze([
        "missingMitigation",
        "missingMitigations"
      ])
    }),
    Object.freeze({
      id: "missing-ownership",
      label: "Missing Knowledge risk ownership",
      aliases: Object.freeze([
        "missingOwner",
        "missingOwners",
        "missingOwnership",
        "ownershipGaps"
      ])
    }),
    Object.freeze({
      id: "risk-omissions",
      label: "Knowledge risk omissions",
      aliases: Object.freeze([
        "riskOmission",
        "riskOmissions",
        "omission",
        "omissions"
      ])
    }),
    Object.freeze({
      id: "declarative-inconsistencies",
      label: "Knowledge risk declarative inconsistencies",
      aliases: Object.freeze([
        "declarativeInconsistency",
        "declarativeInconsistencies",
        "inconsistency",
        "inconsistencies"
      ])
    }),
    Object.freeze({
      id: "risk-gaps",
      label: "Knowledge risk gaps",
      aliases: Object.freeze([
        "riskGap",
        "riskGaps",
        "gaps"
      ])
    })
  ]);

  constructor() {
    Object.freeze(this);
  }

  execute({ metadata = {}, configuration = {}, policy = {} } = {}) {
    const normalizedInput = AIEnterprisePipelineKnowledgeRiskStage.#normalizeInput({
      metadata,
      configuration,
      policy
    });

    const riskDeclarations =
      AIEnterprisePipelineKnowledgeRiskStage.#collectDeclarations(
        normalizedInput,
        AIEnterprisePipelineKnowledgeRiskStage.RISK_REQUIREMENTS
      );

    const gapDeclarations =
      AIEnterprisePipelineKnowledgeRiskStage.#collectDeclarations(
        normalizedInput,
        AIEnterprisePipelineKnowledgeRiskStage.GAP_REQUIREMENTS
      );

    const conflicts =
      AIEnterprisePipelineKnowledgeRiskStage.#detectDeclarativeConflicts(
        riskDeclarations
      );

    const omissions =
      AIEnterprisePipelineKnowledgeRiskStage.#detectOmissions(
        riskDeclarations
      );

    const declaredGaps =
      AIEnterprisePipelineKnowledgeRiskStage.#detectDeclaredGaps(
        gapDeclarations
      );

    const findings =
      AIEnterprisePipelineKnowledgeRiskStage.#buildFindings({
        riskDeclarations,
        gapDeclarations,
        conflicts,
        omissions,
        declaredGaps
      });

    const summary =
      AIEnterprisePipelineKnowledgeRiskStage.#buildSummary({
        riskDeclarations,
        gapDeclarations,
        conflicts,
        omissions,
        declaredGaps,
        findings
      });

    const report = {
      reportType: AIEnterprisePipelineKnowledgeRiskStage.REPORT_TYPE,
      stage: {
        id: AIEnterprisePipelineKnowledgeRiskStage.STAGE_ID,
        name: AIEnterprisePipelineKnowledgeRiskStage.STAGE_NAME,
        domain: AIEnterprisePipelineKnowledgeRiskStage.STAGE_DOMAIN,
        type: AIEnterprisePipelineKnowledgeRiskStage.STAGE_TYPE,
        version: AIEnterprisePipelineKnowledgeRiskStage.STAGE_VERSION
      },
      scope: {
        evaluationMode: "declarative",
        consumedSources: ["metadata", "configuration", "policy"],
        runtimeDataConsumed: false,
        externalSystemsConsumed: false,
        kernelAccessed: false
      },
      input: normalizedInput,
      assessment: {
        riskDeclarations,
        gapDeclarations,
        conflicts,
        omissions,
        declaredGaps
      },
      findings,
      summary
    };

    return AIEnterprisePipelineKnowledgeRiskStage.#deepFreeze(report);
  }

  static #normalizeInput({ metadata, configuration, policy }) {
    return AIEnterprisePipelineKnowledgeRiskStage.#deepFreeze({
      metadata:
        AIEnterprisePipelineKnowledgeRiskStage.#normalizeDeclarativeSource(
          metadata
        ),
      configuration:
        AIEnterprisePipelineKnowledgeRiskStage.#normalizeDeclarativeSource(
          configuration
        ),
      policy:
        AIEnterprisePipelineKnowledgeRiskStage.#normalizeDeclarativeSource(
          policy
        )
    });
  }

  static #normalizeDeclarativeSource(source) {
    if (!AIEnterprisePipelineKnowledgeRiskStage.#isPlainObject(source)) {
      return {};
    }

    return AIEnterprisePipelineKnowledgeRiskStage.#sortObject(
      AIEnterprisePipelineKnowledgeRiskStage.#cloneDeclarativeValue(source)
    );
  }

  static #collectDeclarations(input, requirements) {
    const sources = ["metadata", "configuration", "policy"];

    return requirements.map((requirement) => {
      const sourceDeclarations = sources.map((sourceName) => {
        const matches =
          AIEnterprisePipelineKnowledgeRiskStage.#findAliasMatches(
            input[sourceName],
            requirement.aliases
          );

        return {
          source: sourceName,
          declared: matches.length > 0,
          matches
        };
      });

      const declaredSources = sourceDeclarations
        .filter((entry) => entry.declared)
        .map((entry) => entry.source);

      return {
        requirementId: requirement.id,
        requirementLabel: requirement.label,
        declared: declaredSources.length > 0,
        declaredSources,
        sourceDeclarations
      };
    });
  }

  static #findAliasMatches(source, aliases) {
    if (!AIEnterprisePipelineKnowledgeRiskStage.#isPlainObject(source)) {
      return [];
    }

    const normalizedAliases = aliases.map((alias) =>
      AIEnterprisePipelineKnowledgeRiskStage.#normalizeKey(alias)
    );

    const matches = [];

    AIEnterprisePipelineKnowledgeRiskStage.#walkDeclarativeObject(
      source,
      [],
      (path, key, value) => {
        const normalizedKey =
          AIEnterprisePipelineKnowledgeRiskStage.#normalizeKey(key);

        if (!normalizedAliases.includes(normalizedKey)) {
          return;
        }

        if (
          !AIEnterprisePipelineKnowledgeRiskStage.#isMeaningfullyDeclared(
            value
          )
        ) {
          return;
        }

        matches.push({
          path: [...path, key].join("."),
          key,
          value
        });
      }
    );

    return matches.sort((left, right) =>
      left.path.localeCompare(right.path)
    );
  }

  static #walkDeclarativeObject(value, path, visitor) {
    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        const arrayPath = [...path, String(index)];

        if (
          AIEnterprisePipelineKnowledgeRiskStage.#isPlainObject(item) ||
          Array.isArray(item)
        ) {
          AIEnterprisePipelineKnowledgeRiskStage.#walkDeclarativeObject(
            item,
            arrayPath,
            visitor
          );
        }
      });

      return;
    }

    if (!AIEnterprisePipelineKnowledgeRiskStage.#isPlainObject(value)) {
      return;
    }

    Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .forEach((key) => {
        const nestedValue = value[key];

        visitor(path, key, nestedValue);

        if (
          AIEnterprisePipelineKnowledgeRiskStage.#isPlainObject(nestedValue) ||
          Array.isArray(nestedValue)
        ) {
          AIEnterprisePipelineKnowledgeRiskStage.#walkDeclarativeObject(
            nestedValue,
            [...path, key],
            visitor
          );
        }
      });
  }

  static #detectDeclarativeConflicts(riskDeclarations) {
    const conflicts = [];

    riskDeclarations.forEach((declaration) => {
      const declaredEntries = declaration.sourceDeclarations.filter(
        (entry) => entry.declared
      );

      if (declaredEntries.length < 2) {
        return;
      }

      const sourceFingerprints = declaredEntries.map((entry) => ({
        source: entry.source,
        fingerprint:
          AIEnterprisePipelineKnowledgeRiskStage.#stableSerialize(
            entry.matches.map((match) => match.value)
          )
      }));

      const uniqueFingerprints = [
        ...new Set(sourceFingerprints.map((entry) => entry.fingerprint))
      ];

      if (uniqueFingerprints.length <= 1) {
        return;
      }

      conflicts.push({
        requirementId: declaration.requirementId,
        requirementLabel: declaration.requirementLabel,
        conflictingSources: sourceFingerprints.map((entry) => entry.source),
        sourceFingerprints
      });
    });

    return conflicts;
  }

  static #detectOmissions(riskDeclarations) {
    return riskDeclarations
      .filter((declaration) => !declaration.declared)
      .map((declaration) => ({
        requirementId: declaration.requirementId,
        requirementLabel: declaration.requirementLabel,
        reason: "No declarative value was found in metadata, configuration or policy."
      }));
  }

  static #detectDeclaredGaps(gapDeclarations) {
    return gapDeclarations
      .filter((declaration) => declaration.declared)
      .map((declaration) => ({
        gapId: declaration.requirementId,
        gapLabel: declaration.requirementLabel,
        declaredSources: declaration.declaredSources,
        declarations: declaration.sourceDeclarations
          .filter((entry) => entry.declared)
          .flatMap((entry) =>
            entry.matches.map((match) => ({
              source: entry.source,
              path: match.path,
              value: match.value
            }))
          )
      }));
  }

  static #buildFindings({
    riskDeclarations,
    gapDeclarations,
    conflicts,
    omissions,
    declaredGaps
  }) {
    const findings = [];

    riskDeclarations.forEach((declaration) => {
      findings.push({
        findingId: `risk-requirement:${declaration.requirementId}`,
        category: "risk-requirement",
        subject: declaration.requirementLabel,
        status: declaration.declared ? "declared" : "not-declared",
        sources: declaration.declaredSources
      });
    });

    gapDeclarations
      .filter((declaration) => declaration.declared)
      .forEach((declaration) => {
        findings.push({
          findingId: `risk-gap:${declaration.requirementId}`,
          category: "declared-gap",
          subject: declaration.requirementLabel,
          status: "declared",
          sources: declaration.declaredSources
        });
      });

    conflicts.forEach((conflict) => {
      findings.push({
        findingId: `risk-conflict:${conflict.requirementId}`,
        category: "declarative-conflict",
        subject: conflict.requirementLabel,
        status: "detected",
        sources: conflict.conflictingSources
      });
    });

    omissions.forEach((omission) => {
      findings.push({
        findingId: `risk-omission:${omission.requirementId}`,
        category: "declarative-omission",
        subject: omission.requirementLabel,
        status: "detected",
        sources: []
      });
    });

    declaredGaps.forEach((gap) => {
      findings.push({
        findingId: `risk-declared-gap:${gap.gapId}`,
        category: "risk-gap",
        subject: gap.gapLabel,
        status: "detected",
        sources: gap.declaredSources
      });
    });

    return findings.sort((left, right) =>
      left.findingId.localeCompare(right.findingId)
    );
  }

  static #buildSummary({
    riskDeclarations,
    gapDeclarations,
    conflicts,
    omissions,
    declaredGaps,
    findings
  }) {
    const declaredRiskRequirements = riskDeclarations.filter(
      (declaration) => declaration.declared
    ).length;

    const totalRiskRequirements = riskDeclarations.length;

    const declaredGapRequirements = gapDeclarations.filter(
      (declaration) => declaration.declared
    ).length;

    const coverage =
      totalRiskRequirements === 0
        ? 0
        : Number(
            (
              declaredRiskRequirements / totalRiskRequirements
            ).toFixed(6)
          );

    const assessmentStatus =
      conflicts.length > 0 ||
      omissions.length > 0 ||
      declaredGaps.length > 0
        ? "risk-declarations-incomplete-or-inconsistent"
        : "risk-declarations-complete-and-consistent";

    return {
      assessmentStatus,
      totalRiskRequirements,
      declaredRiskRequirements,
      undeclaredRiskRequirements:
        totalRiskRequirements - declaredRiskRequirements,
      declaredGapRequirements,
      declarativeConflictCount: conflicts.length,
      declarativeOmissionCount: omissions.length,
      declaredRiskGapCount: declaredGaps.length,
      findingCount: findings.length,
      declarativeCoverage: coverage
    };
  }

  static #isMeaningfullyDeclared(value) {
    if (value === null || value === undefined) {
      return false;
    }

    if (typeof value === "string") {
      return value.trim().length > 0;
    }

    if (Array.isArray(value)) {
      return value.length > 0;
    }

    if (AIEnterprisePipelineKnowledgeRiskStage.#isPlainObject(value)) {
      return Object.keys(value).length > 0;
    }

    return typeof value === "boolean" || typeof value === "number";
  }

  static #normalizeKey(value) {
    return String(value)
      .trim()
      .replace(/[\s_-]+/g, "")
      .toLowerCase();
  }

  static #stableSerialize(value) {
    return JSON.stringify(
      AIEnterprisePipelineKnowledgeRiskStage.#sortObject(value)
    );
  }

  static #cloneDeclarativeValue(value) {
    if (Array.isArray(value)) {
      return value.map((item) =>
        AIEnterprisePipelineKnowledgeRiskStage.#cloneDeclarativeValue(item)
      );
    }

    if (AIEnterprisePipelineKnowledgeRiskStage.#isPlainObject(value)) {
      return Object.keys(value).reduce((result, key) => {
        result[key] =
          AIEnterprisePipelineKnowledgeRiskStage.#cloneDeclarativeValue(
            value[key]
          );

        return result;
      }, {});
    }

    if (
      value === null ||
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      return value;
    }

    return String(value);
  }

  static #sortObject(value) {
    if (Array.isArray(value)) {
      return value.map((item) =>
        AIEnterprisePipelineKnowledgeRiskStage.#sortObject(item)
      );
    }

    if (!AIEnterprisePipelineKnowledgeRiskStage.#isPlainObject(value)) {
      return value;
    }

    return Object.keys(value)
      .sort((left, right) => left.localeCompare(right))
      .reduce((result, key) => {
        result[key] =
          AIEnterprisePipelineKnowledgeRiskStage.#sortObject(value[key]);

        return result;
      }, {});
  }

  static #deepFreeze(value) {
    if (
      value === null ||
      (typeof value !== "object" && typeof value !== "function") ||
      Object.isFrozen(value)
    ) {
      return value;
    }

    Reflect.ownKeys(value).forEach((key) => {
      AIEnterprisePipelineKnowledgeRiskStage.#deepFreeze(value[key]);
    });

    return Object.freeze(value);
  }

  static #isPlainObject(value) {
    if (value === null || typeof value !== "object") {
      return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return prototype === Object.prototype || prototype === null;
  }
}