# ARCHITECTURE_FREEZE.md

## Domini congelati
- `src/components/enterprise/designer/widgets/pipeline/infrastructure/`
- `src/components/enterprise/designer/widgets/pipeline/integration/`
- `src/components/enterprise/designer/widgets/pipeline/intelligence/`
- `src/components/enterprise/designer/widgets/pipeline/knowledge/`
- `src/components/enterprise/designer/widgets/pipeline/lifecycle/`

## Stage Optimization congelati
- AIEnterprisePipelineOptimizationRegistryStage.js
- AIEnterprisePipelineOptimizationGovernanceStage.js
- AIEnterprisePipelineOptimizationComplianceStage.js
- AIEnterprisePipelineOptimizationAuditStage.js
- AIEnterprisePipelineOptimizationRiskStage.js
- AIEnterprisePipelineOptimizationSecurityStage.js

## Componenti protetti
- Kernel Enterprise
- `src/components/enterprise/designer/widgets/pipeline/index.js`
- index pubblici dei domini completati
- naming, responsabilità e ordine degli stage

## Vietato senza autorizzazione
Refactoring trasversali, rinomina file, spostamento directory, nuove dipendenze, rimozione di funzioni, modifica di file congelati, modifica anticipata di `optimization/index.js`.
