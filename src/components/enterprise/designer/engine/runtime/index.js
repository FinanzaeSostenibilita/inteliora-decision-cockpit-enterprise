/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Runtime Engine Barrel Export
 */

import * as EngineModule from './EnterpriseRuntimeEngine';
import * as ContainerModule from './EnterpriseRuntimeContainer';
import * as ScopeModule from './EnterpriseRuntimeScope';
import * as LifecycleModule from './EnterpriseRuntimeLifecycle';
import * as SchedulerModule from './EnterpriseRuntimeScheduler';
import * as MonitorModule from './EnterpriseRuntimeMonitor';
import * as EventsModule from './EnterpriseRuntimeEvents';
import * as MetricsModule from './EnterpriseRuntimeMetrics';
import * as DiagnosticsModule from './EnterpriseRuntimeDiagnostics';
import * as SecurityModule from './EnterpriseRuntimeSecurity';
import * as RegistryModule from './EnterpriseRuntimeRegistry';
import * as WorkerPoolModule from './EnterpriseRuntimeWorkerPool';
import * as ServiceDiscoveryModule from './EnterpriseRuntimeServiceDiscovery';
import * as ConfigurationModule from './EnterpriseRuntimeConfiguration';
import * as BootstrapModule from './EnterpriseRuntimeBootstrap';

export * from './EnterpriseRuntimeEngine';
export * from './EnterpriseRuntimeContainer';
export * from './EnterpriseRuntimeScope';
export * from './EnterpriseRuntimeLifecycle';
export * from './EnterpriseRuntimeScheduler';
export * from './EnterpriseRuntimeMonitor';
export * from './EnterpriseRuntimeEvents';
export * from './EnterpriseRuntimeMetrics';
export * from './EnterpriseRuntimeDiagnostics';
export * from './EnterpriseRuntimeSecurity';
export * from './EnterpriseRuntimeRegistry';
export * from './EnterpriseRuntimeWorkerPool';
export * from './EnterpriseRuntimeServiceDiscovery';
export * from './EnterpriseRuntimeConfiguration';
export * from './EnterpriseRuntimeBootstrap';

export const EnterpriseRuntimeEngine =
  EngineModule.default || EngineModule.EnterpriseRuntimeEngine;

export const EnterpriseRuntimeContainer =
  ContainerModule.default || ContainerModule.EnterpriseRuntimeContainer;

export const EnterpriseRuntimeScope =
  ScopeModule.default || ScopeModule.EnterpriseRuntimeScope;

export const EnterpriseRuntimeLifecycle =
  LifecycleModule.default || LifecycleModule.EnterpriseRuntimeLifecycle;

export const EnterpriseRuntimeScheduler =
  SchedulerModule.default || SchedulerModule.EnterpriseRuntimeScheduler;

export const EnterpriseRuntimeMonitor =
  MonitorModule.default || MonitorModule.EnterpriseRuntimeMonitor;

export const EnterpriseRuntimeEvents =
  EventsModule.default || EventsModule.EnterpriseRuntimeEvents;

export const EnterpriseRuntimeMetrics =
  MetricsModule.default || MetricsModule.EnterpriseRuntimeMetrics;

export const EnterpriseRuntimeDiagnostics =
  DiagnosticsModule.default || DiagnosticsModule.EnterpriseRuntimeDiagnostics;

export const EnterpriseRuntimeSecurity =
  SecurityModule.default || SecurityModule.EnterpriseRuntimeSecurity;

export const EnterpriseRuntimeRegistry =
  RegistryModule.default || RegistryModule.EnterpriseRuntimeRegistry;

export const EnterpriseRuntimeWorkerPool =
  WorkerPoolModule.default || WorkerPoolModule.EnterpriseRuntimeWorkerPool;

export const EnterpriseRuntimeServiceDiscovery =
  ServiceDiscoveryModule.default ||
  ServiceDiscoveryModule.EnterpriseRuntimeServiceDiscovery;

export const EnterpriseRuntimeConfiguration =
  ConfigurationModule.default ||
  ConfigurationModule.EnterpriseRuntimeConfiguration;

export const EnterpriseRuntimeBootstrap =
  BootstrapModule.default || BootstrapModule.EnterpriseRuntimeBootstrap;

export const ENTERPRISE_RUNTIME_VERSION = '2.0.0';

export const ENTERPRISE_RUNTIME_STATUS = Object.freeze({
  CREATED: 'created',
  CONFIGURED: 'configured',
  BOOTSTRAPPING: 'bootstrapping',
  READY: 'ready',
  RUNNING: 'running',
  PAUSED: 'paused',
  STOPPING: 'stopping',
  STOPPED: 'stopped',
  FAILED: 'failed',
  DISPOSED: 'disposed',
});

export const ENTERPRISE_RUNTIME_MODULES = Object.freeze({
  ENGINE: 'engine',
  CONTAINER: 'container',
  SCOPE: 'scope',
  LIFECYCLE: 'lifecycle',
  SCHEDULER: 'scheduler',
  MONITOR: 'monitor',
  EVENTS: 'events',
  METRICS: 'metrics',
  DIAGNOSTICS: 'diagnostics',
  SECURITY: 'security',
  REGISTRY: 'registry',
  WORKER_POOL: 'workerPool',
  SERVICE_DISCOVERY: 'serviceDiscovery',
  CONFIGURATION: 'configuration',
  BOOTSTRAP: 'bootstrap',
});

export const ENTERPRISE_RUNTIME_DEFAULTS = Object.freeze({
  version: ENTERPRISE_RUNTIME_VERSION,
  environment: 'enterprise',
  strictMode: true,
  diagnosticsEnabled: true,
  metricsEnabled: true,
  monitoringEnabled: true,
  securityEnabled: true,
  serviceDiscoveryEnabled: true,
  workerPoolEnabled: true,
  lifecycleEnabled: true,
  schedulerEnabled: true,
  eventsEnabled: true,
});

export function createEnterpriseRuntimeConfiguration(options = {}) {
  return EnterpriseRuntimeConfiguration
    ? new EnterpriseRuntimeConfiguration(options)
    : {
        ...ENTERPRISE_RUNTIME_DEFAULTS,
        ...options,
      };
}

export function createEnterpriseRuntimeContainer(options = {}) {
  return EnterpriseRuntimeContainer
    ? new EnterpriseRuntimeContainer(options)
    : null;
}

export function createEnterpriseRuntime(config = {}, dependencies = {}) {
  const configuration = config?.__isEnterpriseRuntimeConfiguration
    ? config
    : createEnterpriseRuntimeConfiguration(config);

  const container =
    dependencies.container || createEnterpriseRuntimeContainer({ configuration });

  const registry =
    dependencies.registry ||
    (EnterpriseRuntimeRegistry
      ? new EnterpriseRuntimeRegistry({ configuration, container })
      : null);

  const events =
    dependencies.events ||
    (EnterpriseRuntimeEvents
      ? new EnterpriseRuntimeEvents({ configuration, container, registry })
      : null);

  const metrics =
    dependencies.metrics ||
    (EnterpriseRuntimeMetrics
      ? new EnterpriseRuntimeMetrics({ configuration, container, registry, events })
      : null);

  const diagnostics =
    dependencies.diagnostics ||
    (EnterpriseRuntimeDiagnostics
      ? new EnterpriseRuntimeDiagnostics({
          configuration,
          container,
          registry,
          events,
          metrics,
        })
      : null);

  const security =
    dependencies.security ||
    (EnterpriseRuntimeSecurity
      ? new EnterpriseRuntimeSecurity({
          configuration,
          container,
          registry,
          events,
          metrics,
          diagnostics,
        })
      : null);

  const scheduler =
    dependencies.scheduler ||
    (EnterpriseRuntimeScheduler
      ? new EnterpriseRuntimeScheduler({
          configuration,
          container,
          registry,
          events,
          metrics,
          diagnostics,
        })
      : null);

  const monitor =
    dependencies.monitor ||
    (EnterpriseRuntimeMonitor
      ? new EnterpriseRuntimeMonitor({
          configuration,
          container,
          registry,
          events,
          metrics,
          diagnostics,
          scheduler,
        })
      : null);

  const workerPool =
    dependencies.workerPool ||
    (EnterpriseRuntimeWorkerPool
      ? new EnterpriseRuntimeWorkerPool({
          configuration,
          container,
          registry,
          events,
          metrics,
          diagnostics,
          scheduler,
        })
      : null);

  const serviceDiscovery =
    dependencies.serviceDiscovery ||
    (EnterpriseRuntimeServiceDiscovery
      ? new EnterpriseRuntimeServiceDiscovery({
          configuration,
          container,
          registry,
          events,
          metrics,
          diagnostics,
        })
      : null);

  const scope =
    dependencies.scope ||
    (EnterpriseRuntimeScope
      ? new EnterpriseRuntimeScope({
          configuration,
          container,
          registry,
          events,
          metrics,
          diagnostics,
        })
      : null);

  const lifecycle =
    dependencies.lifecycle ||
    (EnterpriseRuntimeLifecycle
      ? new EnterpriseRuntimeLifecycle({
          configuration,
          container,
          registry,
          events,
          metrics,
          diagnostics,
          scheduler,
          monitor,
          workerPool,
          serviceDiscovery,
          scope,
        })
      : null);

  const bootstrap =
    dependencies.bootstrap ||
    (EnterpriseRuntimeBootstrap
      ? new EnterpriseRuntimeBootstrap({
          configuration,
          container,
          registry,
          events,
          metrics,
          diagnostics,
          security,
          scheduler,
          monitor,
          workerPool,
          serviceDiscovery,
          scope,
          lifecycle,
        })
      : null);

  if (!EnterpriseRuntimeEngine) {
    return {
      configuration,
      container,
      registry,
      events,
      metrics,
      diagnostics,
      security,
      scheduler,
      monitor,
      workerPool,
      serviceDiscovery,
      scope,
      lifecycle,
      bootstrap,
      status: ENTERPRISE_RUNTIME_STATUS.CREATED,
      version: ENTERPRISE_RUNTIME_VERSION,
    };
  }

  return new EnterpriseRuntimeEngine({
    configuration,
    container,
    registry,
    events,
    metrics,
    diagnostics,
    security,
    scheduler,
    monitor,
    workerPool,
    serviceDiscovery,
    scope,
    lifecycle,
    bootstrap,
    ...dependencies,
  });
}

export async function bootstrapEnterpriseRuntime(config = {}, dependencies = {}) {
  const runtime = createEnterpriseRuntime(config, dependencies);

  if (runtime?.bootstrap && typeof runtime.bootstrap === 'function') {
    await runtime.bootstrap();
    return runtime;
  }

  if (runtime?.bootstrap?.start && typeof runtime.bootstrap.start === 'function') {
    await runtime.bootstrap.start();
    return runtime;
  }

  if (runtime?.bootstrap?.execute && typeof runtime.bootstrap.execute === 'function') {
    await runtime.bootstrap.execute();
    return runtime;
  }

  if (runtime?.start && typeof runtime.start === 'function') {
    await runtime.start();
    return runtime;
  }

  return runtime;
}

export const RuntimeEngine = EnterpriseRuntimeEngine;
export const RuntimeContainer = EnterpriseRuntimeContainer;
export const RuntimeScope = EnterpriseRuntimeScope;
export const RuntimeLifecycle = EnterpriseRuntimeLifecycle;
export const RuntimeScheduler = EnterpriseRuntimeScheduler;
export const RuntimeMonitor = EnterpriseRuntimeMonitor;
export const RuntimeEvents = EnterpriseRuntimeEvents;
export const RuntimeMetrics = EnterpriseRuntimeMetrics;
export const RuntimeDiagnostics = EnterpriseRuntimeDiagnostics;
export const RuntimeSecurity = EnterpriseRuntimeSecurity;
export const RuntimeRegistry = EnterpriseRuntimeRegistry;
export const RuntimeWorkerPool = EnterpriseRuntimeWorkerPool;
export const RuntimeServiceDiscovery = EnterpriseRuntimeServiceDiscovery;
export const RuntimeConfiguration = EnterpriseRuntimeConfiguration;
export const RuntimeBootstrap = EnterpriseRuntimeBootstrap;

const RuntimeEngineExports = Object.freeze({
  version: ENTERPRISE_RUNTIME_VERSION,
  status: ENTERPRISE_RUNTIME_STATUS,
  modules: ENTERPRISE_RUNTIME_MODULES,
  defaults: ENTERPRISE_RUNTIME_DEFAULTS,

  EnterpriseRuntimeEngine,
  EnterpriseRuntimeContainer,
  EnterpriseRuntimeScope,
  EnterpriseRuntimeLifecycle,
  EnterpriseRuntimeScheduler,
  EnterpriseRuntimeMonitor,
  EnterpriseRuntimeEvents,
  EnterpriseRuntimeMetrics,
  EnterpriseRuntimeDiagnostics,
  EnterpriseRuntimeSecurity,
  EnterpriseRuntimeRegistry,
  EnterpriseRuntimeWorkerPool,
  EnterpriseRuntimeServiceDiscovery,
  EnterpriseRuntimeConfiguration,
  EnterpriseRuntimeBootstrap,

  RuntimeEngine,
  RuntimeContainer,
  RuntimeScope,
  RuntimeLifecycle,
  RuntimeScheduler,
  RuntimeMonitor,
  RuntimeEvents,
  RuntimeMetrics,
  RuntimeDiagnostics,
  RuntimeSecurity,
  RuntimeRegistry,
  RuntimeWorkerPool,
  RuntimeServiceDiscovery,
  RuntimeConfiguration,
  RuntimeBootstrap,

  createEnterpriseRuntime,
  createEnterpriseRuntimeConfiguration,
  createEnterpriseRuntimeContainer,
  bootstrapEnterpriseRuntime,
});

export default RuntimeEngineExports;