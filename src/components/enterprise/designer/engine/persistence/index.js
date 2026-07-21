/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Persistence Engine - Enterprise Index
 *
 * Path:
 * src/components/enterprise/designer/engine/persistence/index.js
 */

import EnterprisePersistenceEngine from './EnterprisePersistenceEngine';
import EnterprisePersistenceAdapter from './EnterprisePersistenceAdapter';
import EnterprisePersistenceStore from './EnterprisePersistenceStore';
import EnterprisePersistenceSerializer from './EnterprisePersistenceSerializer';
import EnterprisePersistenceValidator from './EnterprisePersistenceValidator';
import EnterprisePersistenceRecovery from './EnterprisePersistenceRecovery';
import EnterprisePersistenceVersionManager from './EnterprisePersistenceVersionManager';
import EnterprisePersistenceMigration from './EnterprisePersistenceMigration';
import EnterprisePersistenceBackup from './EnterprisePersistenceBackup';
import EnterprisePersistenceCompression from './EnterprisePersistenceCompression';
import EnterprisePersistenceEncryption from './EnterprisePersistenceEncryption';
import EnterprisePersistenceIntegrity from './EnterprisePersistenceIntegrity';
import EnterprisePersistenceChecksum from './EnterprisePersistenceChecksum';
import EnterprisePersistenceExporter from './EnterprisePersistenceExporter';
import EnterprisePersistenceImporter from './EnterprisePersistenceImporter';
import EnterprisePersistenceAudit from './EnterprisePersistenceAudit';
import EnterprisePersistenceSnapshot from './EnterprisePersistenceSnapshot';
import EnterprisePersistenceTransaction from './EnterprisePersistenceTransaction';
import EnterprisePersistenceCache from './EnterprisePersistenceCache';
import EnterprisePersistenceScheduler from './EnterprisePersistenceScheduler';
import EnterprisePersistenceMonitor from './EnterprisePersistenceMonitor';
import EnterprisePersistenceMetrics from './EnterprisePersistenceMetrics';
import EnterprisePersistenceRegistry from './EnterprisePersistenceRegistry';

const ENTERPRISE_PERSISTENCE_VERSION = '2.0.0';
const ENTERPRISE_PERSISTENCE_NAMESPACE = 'Inteliora.Persistence.Engine';

const DEFAULT_BOOTSTRAP_OPTIONS = Object.freeze({
  singleton: true,
  lazy: false,
  autoStart: true,
  autoRegister: true,
  enableHealth: true,
  enableMetrics: true,
  enableAudit: true,
  enableHooks: true,
  enableEvents: true,
  enableScheduler: true,
  enableMonitor: true,
  strict: false,
  environment: 'production',
  namespace: ENTERPRISE_PERSISTENCE_NAMESPACE,
});

const MODULE_DEFINITIONS = Object.freeze([
  { key: 'adapter', name: 'EnterprisePersistenceAdapter', ClassRef: EnterprisePersistenceAdapter },
  { key: 'store', name: 'EnterprisePersistenceStore', ClassRef: EnterprisePersistenceStore },
  { key: 'serializer', name: 'EnterprisePersistenceSerializer', ClassRef: EnterprisePersistenceSerializer },
  { key: 'validator', name: 'EnterprisePersistenceValidator', ClassRef: EnterprisePersistenceValidator },
  { key: 'recovery', name: 'EnterprisePersistenceRecovery', ClassRef: EnterprisePersistenceRecovery },
  { key: 'versionManager', name: 'EnterprisePersistenceVersionManager', ClassRef: EnterprisePersistenceVersionManager },
  { key: 'migration', name: 'EnterprisePersistenceMigration', ClassRef: EnterprisePersistenceMigration },
  { key: 'backup', name: 'EnterprisePersistenceBackup', ClassRef: EnterprisePersistenceBackup },
  { key: 'compression', name: 'EnterprisePersistenceCompression', ClassRef: EnterprisePersistenceCompression },
  { key: 'encryption', name: 'EnterprisePersistenceEncryption', ClassRef: EnterprisePersistenceEncryption },
  { key: 'integrity', name: 'EnterprisePersistenceIntegrity', ClassRef: EnterprisePersistenceIntegrity },
  { key: 'checksum', name: 'EnterprisePersistenceChecksum', ClassRef: EnterprisePersistenceChecksum },
  { key: 'exporter', name: 'EnterprisePersistenceExporter', ClassRef: EnterprisePersistenceExporter },
  { key: 'importer', name: 'EnterprisePersistenceImporter', ClassRef: EnterprisePersistenceImporter },
  { key: 'audit', name: 'EnterprisePersistenceAudit', ClassRef: EnterprisePersistenceAudit },
  { key: 'snapshot', name: 'EnterprisePersistenceSnapshot', ClassRef: EnterprisePersistenceSnapshot },
  { key: 'transaction', name: 'EnterprisePersistenceTransaction', ClassRef: EnterprisePersistenceTransaction },
  { key: 'cache', name: 'EnterprisePersistenceCache', ClassRef: EnterprisePersistenceCache },
  { key: 'scheduler', name: 'EnterprisePersistenceScheduler', ClassRef: EnterprisePersistenceScheduler },
  { key: 'monitor', name: 'EnterprisePersistenceMonitor', ClassRef: EnterprisePersistenceMonitor },
  { key: 'metrics', name: 'EnterprisePersistenceMetrics', ClassRef: EnterprisePersistenceMetrics },
  { key: 'registry', name: 'EnterprisePersistenceRegistry', ClassRef: EnterprisePersistenceRegistry },
]);

let singletonInstance = null;
let bootstrapPromise = null;
let bootstrapLock = false;

class EnterprisePersistenceEventBus {
  constructor() {
    this.listeners = new Map();
  }

  on(event, handler) {
    if (typeof handler !== 'function') return () => {};
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(handler);
    return () => this.off(event, handler);
  }

  once(event, handler) {
    const unsubscribe = this.on(event, (...args) => {
      unsubscribe();
      handler(...args);
    });
    return unsubscribe;
  }

  off(event, handler) {
    const handlers = this.listeners.get(event);
    if (!handlers) return false;
    return handlers.delete(handler);
  }

  emit(event, payload) {
    const handlers = this.listeners.get(event);
    if (!handlers) return true;

    for (const handler of handlers) {
      try {
        handler(payload);
      } catch (error) {
        console.error(`[${ENTERPRISE_PERSISTENCE_NAMESPACE}] event handler failure`, {
          event,
          error,
        });
      }
    }

    return true;
  }

  clear(event) {
    if (event) this.listeners.delete(event);
    else this.listeners.clear();
  }
}

class EnterprisePersistenceContainer {
  constructor() {
    this.services = new Map();
    this.factories = new Map();
  }

  register(key, value) {
    this.services.set(key, value);
    return value;
  }

  factory(key, resolver) {
    if (typeof resolver !== 'function') {
      throw new TypeError(`Factory resolver for "${key}" must be a function.`);
    }

    this.factories.set(key, resolver);
    return resolver;
  }

  has(key) {
    return this.services.has(key) || this.factories.has(key);
  }

  resolve(key) {
    if (this.services.has(key)) return this.services.get(key);

    if (this.factories.has(key)) {
      const value = this.factories.get(key)(this);
      this.services.set(key, value);
      return value;
    }

    return null;
  }

  entries() {
    return Object.fromEntries(this.services.entries());
  }
}

const createEnterpriseLogger = (options = {}) => {
  const enabled = options.logger !== false;
  const externalLogger = options.logger && typeof options.logger === 'object' ? options.logger : null;

  const write = (level, message, payload) => {
    if (!enabled) return;

    const target =
      externalLogger && typeof externalLogger[level] === 'function'
        ? externalLogger
        : console;

    const fn =
      typeof target[level] === 'function'
        ? target[level]
        : typeof target.log === 'function'
          ? target.log
          : null;

    if (!fn) return;

    fn.call(target, `[${ENTERPRISE_PERSISTENCE_NAMESPACE}] ${message}`, payload || '');
  };

  return Object.freeze({
    debug: (message, payload) => write('debug', message, payload),
    info: (message, payload) => write('info', message, payload),
    warn: (message, payload) => write('warn', message, payload),
    error: (message, payload) => write('error', message, payload),
  });
};

const isConstructable = (ClassRef) => typeof ClassRef === 'function';

const safeCall = async (target, methods, ...args) => {
  if (!target) return undefined;

  const methodList = Array.isArray(methods) ? methods : [methods];

  for (const method of methodList) {
    if (typeof target[method] === 'function') {
      return target[method](...args);
    }
  }

  return undefined;
};

const safeCallSync = (target, methods, ...args) => {
  if (!target) return undefined;

  const methodList = Array.isArray(methods) ? methods : [methods];

  for (const method of methodList) {
    if (typeof target[method] === 'function') {
      return target[method](...args);
    }
  }

  return undefined;
};

const buildModuleContext = ({
  options,
  container,
  eventBus,
  logger,
  registry,
  metrics,
  audit,
}) => ({
  namespace: options.namespace,
  version: ENTERPRISE_PERSISTENCE_VERSION,
  environment: options.environment,
  options,
  container,
  eventBus,
  logger,
  registry,
  metrics,
  audit,
});

const instantiateModule = (definition, context, overrides = {}) => {
  if (overrides[definition.key]) return overrides[definition.key];

  const { ClassRef } = definition;

  if (!isConstructable(ClassRef)) return ClassRef;

  try {
    return new ClassRef(context);
  } catch (firstError) {
    try {
      return new ClassRef(context.options);
    } catch (secondError) {
      try {
        return new ClassRef();
      } catch (thirdError) {
        if (context.options.strict) throw firstError;
        context.logger.warn(`Module "${definition.name}" could not be instantiated.`, {
          firstError,
          secondError,
          thirdError,
        });
        return null;
      }
    }
  }
};

const registerInRegistry = async (registry, definition, instance, context) => {
  if (!registry || !instance) return;

  const descriptor = {
    key: definition.key,
    name: definition.name,
    namespace: context.namespace,
    version: ENTERPRISE_PERSISTENCE_VERSION,
    instance,
    createdAt: new Date().toISOString(),
    lifecycle: 'registered',
  };

  await safeCall(registry, ['register', 'set', 'add'], definition.key, descriptor);
  await safeCall(registry, ['registerModule', 'addModule'], descriptor);
};

const wireModule = async (definition, instance, context) => {
  if (!instance) return;

  await safeCall(instance, ['setContext', 'configureContext'], context);
  await safeCall(instance, ['setContainer', 'useContainer'], context.container);
  await safeCall(instance, ['setRegistry', 'useRegistry'], context.registry);
  await safeCall(instance, ['setEventBus', 'useEventBus'], context.eventBus);
  await safeCall(instance, ['setLogger', 'useLogger'], context.logger);
  await safeCall(instance, ['setMetrics', 'useMetrics'], context.metrics);
  await safeCall(instance, ['setAudit', 'useAudit'], context.audit);

  if (context.options.enableHooks) {
    await safeCall(instance, ['initializeHooks', 'initHooks', 'setupHooks'], context);
  }

  if (context.options.enableEvents) {
    await safeCall(instance, ['initializeEvents', 'initEvents', 'setupEvents'], context.eventBus);
  }

  await registerInRegistry(context.registry, definition, instance, context);
};

const initializeLifecycle = async (modules, context) => {
  for (const definition of MODULE_DEFINITIONS) {
    const instance = modules[definition.key];
    if (!instance) continue;

    await safeCall(instance, ['bootstrap', 'initialize', 'init', 'start'], context);
    context.eventBus.emit('persistence:module:initialized', {
      key: definition.key,
      name: definition.name,
    });
  }
};

const initializeHealth = async (modules, context) => {
  if (!context.options.enableHealth) return;

  const monitor = modules.monitor;
  const registry = modules.registry;

  await safeCall(monitor, ['initializeHealth', 'initHealth', 'startHealthChecks'], {
    modules,
    registry,
    eventBus: context.eventBus,
    metrics: context.metrics,
  });

  await safeCall(registry, ['setHealthProvider', 'registerHealthProvider'], async () => {
    const health = {};

    for (const definition of MODULE_DEFINITIONS) {
      const instance = modules[definition.key];

      health[definition.key] =
        (await safeCall(instance, ['health', 'getHealth', 'checkHealth'])) || {
          status: instance ? 'available' : 'unavailable',
        };
    }

    return {
      status: 'ok',
      namespace: context.namespace,
      version: ENTERPRISE_PERSISTENCE_VERSION,
      checkedAt: new Date().toISOString(),
      modules: health,
    };
  });
};

const initializeMetrics = async (modules, context) => {
  if (!context.options.enableMetrics || !modules.metrics) return;

  await safeCall(modules.metrics, ['bootstrap', 'initialize', 'init'], {
    namespace: context.namespace,
    modules,
    eventBus: context.eventBus,
  });

  await safeCall(modules.metrics, ['increment', 'count'], 'persistence.bootstrap.completed', 1);
};

const initializeAudit = async (modules, context) => {
  if (!context.options.enableAudit || !modules.audit) return;

  await safeCall(modules.audit, ['bootstrap', 'initialize', 'init'], {
    namespace: context.namespace,
    modules,
    eventBus: context.eventBus,
  });

  await safeCall(modules.audit, ['record', 'log', 'write'], {
    type: 'PERSISTENCE_BOOTSTRAP_COMPLETED',
    namespace: context.namespace,
    version: ENTERPRISE_PERSISTENCE_VERSION,
    timestamp: new Date().toISOString(),
  });
};

const createEngineInstance = async (modules, context) => {
  const engineContext = {
    ...context,
    modules,
    adapter: modules.adapter,
    store: modules.store,
    serializer: modules.serializer,
    validator: modules.validator,
    recovery: modules.recovery,
    versionManager: modules.versionManager,
    migration: modules.migration,
    backup: modules.backup,
    compression: modules.compression,
    encryption: modules.encryption,
    integrity: modules.integrity,
    checksum: modules.checksum,
    exporter: modules.exporter,
    importer: modules.importer,
    audit: modules.audit,
    snapshot: modules.snapshot,
    transaction: modules.transaction,
    cache: modules.cache,
    scheduler: modules.scheduler,
    monitor: modules.monitor,
    metrics: modules.metrics,
    registry: modules.registry,
  };

  let engine;

  try {
    engine = new EnterprisePersistenceEngine(engineContext);
  } catch (firstError) {
    try {
      engine = new EnterprisePersistenceEngine(engineContext.options);
    } catch (secondError) {
      if (context.options.strict) throw firstError;
      context.logger.warn('EnterprisePersistenceEngine fallback initialization used.', {
        firstError,
        secondError,
      });
      engine = new EnterprisePersistenceEngine();
    }
  }

  await safeCall(engine, ['setContext', 'configureContext'], engineContext);
  await safeCall(engine, ['setModules', 'useModules'], modules);
  await safeCall(engine, ['setRegistry', 'useRegistry'], modules.registry);
  await safeCall(engine, ['setMetrics', 'useMetrics'], modules.metrics);
  await safeCall(engine, ['setAudit', 'useAudit'], modules.audit);
  await safeCall(engine, ['setEventBus', 'useEventBus'], context.eventBus);

  if (context.options.autoStart) {
    await safeCall(engine, ['bootstrap', 'initialize', 'init', 'start'], engineContext);
  }

  return engine;
};

export const createPersistenceEngine = async (options = {}) => {
  const finalOptions = {
    ...DEFAULT_BOOTSTRAP_OPTIONS,
    ...options,
  };

  if (finalOptions.singleton && singletonInstance) {
    return singletonInstance;
  }

  if (finalOptions.singleton && bootstrapPromise) {
    return bootstrapPromise;
  }

  if (bootstrapLock) {
    return bootstrapPromise;
  }

  bootstrapLock = true;

  bootstrapPromise = (async () => {
    const logger = createEnterpriseLogger(finalOptions);
    const container = new EnterprisePersistenceContainer();
    const eventBus = new EnterprisePersistenceEventBus();

    const baseContext = {
      options: finalOptions,
      container,
      eventBus,
      logger,
      registry: null,
      metrics: null,
      audit: null,
    };

    const modules = {};

    for (const definition of MODULE_DEFINITIONS) {
      const context = buildModuleContext({
        ...baseContext,
        registry: modules.registry || null,
        metrics: modules.metrics || null,
        audit: modules.audit || null,
      });

      const instance = finalOptions.lazy
        ? null
        : instantiateModule(definition, context, finalOptions.modules || {});

      modules[definition.key] = instance;

      container.register(definition.key, instance);
      container.register(definition.name, instance);
    }

    baseContext.registry = modules.registry;
    baseContext.metrics = modules.metrics;
    baseContext.audit = modules.audit;

    const context = buildModuleContext(baseContext);

    container.register('container', container);
    container.register('eventBus', eventBus);
    container.register('logger', logger);
    container.register('options', finalOptions);
    container.register('modules', modules);

    if (finalOptions.lazy) {
      for (const definition of MODULE_DEFINITIONS) {
        container.factory(definition.key, () => {
          if (!modules[definition.key]) {
            modules[definition.key] = instantiateModule(definition, context, finalOptions.modules || {});
            wireModule(definition, modules[definition.key], context);
          }

          return modules[definition.key];
        });
      }
    }

    if (finalOptions.autoRegister) {
      for (const definition of MODULE_DEFINITIONS) {
        await wireModule(definition, modules[definition.key], context);
      }
    }

    await initializeMetrics(modules, context);
    await initializeAudit(modules, context);
    await initializeHealth(modules, context);
    await initializeLifecycle(modules, context);

    const engine = await createEngineInstance(modules, context);

    container.register('engine', engine);
    container.register('EnterprisePersistenceEngine', engine);

    await registerInRegistry(
      modules.registry,
      { key: 'engine', name: 'EnterprisePersistenceEngine' },
      engine,
      context
    );

    eventBus.emit('persistence:bootstrap:completed', {
      namespace: finalOptions.namespace,
      version: ENTERPRISE_PERSISTENCE_VERSION,
      modules: Object.keys(modules),
      timestamp: new Date().toISOString(),
    });

    logger.info('Persistence Engine bootstrap completed.', {
      version: ENTERPRISE_PERSISTENCE_VERSION,
      modules: Object.keys(modules).length,
    });

    const runtime = Object.freeze({
      engine,
      modules,
      container,
      eventBus,
      logger,
      registry: modules.registry,
      metrics: modules.metrics,
      audit: modules.audit,
      version: ENTERPRISE_PERSISTENCE_VERSION,
      namespace: finalOptions.namespace,

      get: (key) => container.resolve(key),
      has: (key) => container.has(key),
      on: (...args) => eventBus.on(...args),
      once: (...args) => eventBus.once(...args),
      off: (...args) => eventBus.off(...args),
      emit: (...args) => eventBus.emit(...args),

      health: async () => {
        const health = await safeCall(modules.monitor, ['health', 'getHealth', 'checkHealth']);
        if (health) return health;

        return {
          status: 'ok',
          namespace: finalOptions.namespace,
          version: ENTERPRISE_PERSISTENCE_VERSION,
          modules: Object.fromEntries(
            Object.entries(modules).map(([key, value]) => [
              key,
              value ? 'available' : 'unavailable',
            ])
          ),
          checkedAt: new Date().toISOString(),
        };
      },

      shutdown: async () => {
        eventBus.emit('persistence:shutdown:started', {
          timestamp: new Date().toISOString(),
        });

        for (const definition of [...MODULE_DEFINITIONS].reverse()) {
          await safeCall(modules[definition.key], ['shutdown', 'destroy', 'dispose', 'stop']);
        }

        await safeCall(engine, ['shutdown', 'destroy', 'dispose', 'stop']);

        eventBus.clear();

        if (singletonInstance === runtime) singletonInstance = null;
        bootstrapPromise = null;
        bootstrapLock = false;
      },
    });

    if (finalOptions.singleton) singletonInstance = runtime;

    return runtime;
  })();

  try {
    return await bootstrapPromise;
  } finally {
    bootstrapLock = false;
  }
};

export const bootstrapEnterprisePersistence = createPersistenceEngine;

export const getPersistenceEngineSingleton = async (options = {}) => {
  if (singletonInstance) return singletonInstance;
  return createPersistenceEngine({
    ...options,
    singleton: true,
  });
};

export const resetPersistenceEngineSingleton = async () => {
  if (singletonInstance && typeof singletonInstance.shutdown === 'function') {
    await singletonInstance.shutdown();
  }

  singletonInstance = null;
  bootstrapPromise = null;
  bootstrapLock = false;

  return true;
};

export const createPersistenceModuleRegistry = () => {
  const registry = new EnterprisePersistenceRegistry();

  for (const definition of MODULE_DEFINITIONS) {
    safeCallSync(registry, ['register', 'set', 'add'], definition.key, {
      key: definition.key,
      name: definition.name,
      ClassRef: definition.ClassRef,
      namespace: ENTERPRISE_PERSISTENCE_NAMESPACE,
      version: ENTERPRISE_PERSISTENCE_VERSION,
    });
  }

  return registry;
};

export const discoverPersistenceServices = () =>
  MODULE_DEFINITIONS.map(({ key, name, ClassRef }) => ({
    key,
    name,
    available: Boolean(ClassRef),
    namespace: ENTERPRISE_PERSISTENCE_NAMESPACE,
    version: ENTERPRISE_PERSISTENCE_VERSION,
  }));

export const ENTERPRISE_PERSISTENCE_MODULES = Object.freeze(
  MODULE_DEFINITIONS.reduce((acc, definition) => {
    acc[definition.key] = definition.name;
    return acc;
  }, {})
);

export {
  EnterprisePersistenceEngine,
  EnterprisePersistenceAdapter,
  EnterprisePersistenceStore,
  EnterprisePersistenceSerializer,
  EnterprisePersistenceValidator,
  EnterprisePersistenceRecovery,
  EnterprisePersistenceVersionManager,
  EnterprisePersistenceMigration,
  EnterprisePersistenceBackup,
  EnterprisePersistenceCompression,
  EnterprisePersistenceEncryption,
  EnterprisePersistenceIntegrity,
  EnterprisePersistenceChecksum,
  EnterprisePersistenceExporter,
  EnterprisePersistenceImporter,
  EnterprisePersistenceAudit,
  EnterprisePersistenceSnapshot,
  EnterprisePersistenceTransaction,
  EnterprisePersistenceCache,
  EnterprisePersistenceScheduler,
  EnterprisePersistenceMonitor,
  EnterprisePersistenceMetrics,
  EnterprisePersistenceRegistry,
  EnterprisePersistenceContainer,
  EnterprisePersistenceEventBus,
};

export default {
  version: ENTERPRISE_PERSISTENCE_VERSION,
  namespace: ENTERPRISE_PERSISTENCE_NAMESPACE,

  createPersistenceEngine,
  bootstrapEnterprisePersistence,
  getPersistenceEngineSingleton,
  resetPersistenceEngineSingleton,
  createPersistenceModuleRegistry,
  discoverPersistenceServices,

  EnterprisePersistenceEngine,
  EnterprisePersistenceAdapter,
  EnterprisePersistenceStore,
  EnterprisePersistenceSerializer,
  EnterprisePersistenceValidator,
  EnterprisePersistenceRecovery,
  EnterprisePersistenceVersionManager,
  EnterprisePersistenceMigration,
  EnterprisePersistenceBackup,
  EnterprisePersistenceCompression,
  EnterprisePersistenceEncryption,
  EnterprisePersistenceIntegrity,
  EnterprisePersistenceChecksum,
  EnterprisePersistenceExporter,
  EnterprisePersistenceImporter,
  EnterprisePersistenceAudit,
  EnterprisePersistenceSnapshot,
  EnterprisePersistenceTransaction,
  EnterprisePersistenceCache,
  EnterprisePersistenceScheduler,
  EnterprisePersistenceMonitor,
  EnterprisePersistenceMetrics,
  EnterprisePersistenceRegistry,
};