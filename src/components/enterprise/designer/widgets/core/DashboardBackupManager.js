import DashboardRegistry from './DashboardRegistry';
import DashboardSerializer from './DashboardSerializer';
import DashboardImporter from './DashboardImporter';
import DashboardExporter from './DashboardExporter';
import DashboardStateManager from './DashboardStateManager';
import DashboardValidationEngine from './DashboardValidationEngine';

import WidgetCoreRegistry from '../../widgets/core/WidgetCoreRegistry';
import WidgetLifecycleManager from '../../widgets/core/WidgetLifecycleManager';

class DashboardBackupManager {
  constructor() {
    this.backups = new Map();
    this.catalog = new Map();
    this.providers = new Map();
    this.hooks = {
      beforeBackup: [],
      afterBackup: [],
      beforeRestore: [],
      afterRestore: []
    };

    this.defaultProvider = 'local';
    this.schemaVersion = '2.0.0';

    this.retentionPolicy = {
      maxBackupsPerDashboard: 50,
      maxAgeDays: 90,
      preserveManualBackups: true
    };

    this.registerStorageProvider('local', {
      save: async backup => {
        this.backups.set(backup.id, backup);
        return backup;
      },
      load: async backupId => this.backups.get(backupId),
      delete: async backupId => this.backups.delete(backupId),
      list: async () => Array.from(this.backups.values())
    });
  }

  registerStorageProvider(name, provider) {
    if (!name || typeof name !== 'string') {
      throw new Error('Invalid storage provider name.');
    }

    const requiredMethods = ['save', 'load', 'delete', 'list'];
    for (const method of requiredMethods) {
      if (typeof provider?.[method] !== 'function') {
        throw new Error(`Storage provider "${name}" must implement ${method}().`);
      }
    }

    this.providers.set(name, provider);
  }

  setDefaultProvider(name) {
    if (!this.providers.has(name)) {
      throw new Error(`Storage provider "${name}" is not registered.`);
    }

    this.defaultProvider = name;
  }

  on(hookName, callback) {
    if (!this.hooks[hookName]) {
      throw new Error(`Unsupported backup hook "${hookName}".`);
    }

    if (typeof callback !== 'function') {
      throw new Error('Hook callback must be a function.');
    }

    this.hooks[hookName].push(callback);
  }

  async createBackup(dashboardId, options = {}) {
    const providerName = options.provider || this.defaultProvider;
    const provider = this.getProvider(providerName);

    const dashboard = DashboardRegistry.get(dashboardId);

    if (!dashboard) {
      throw new Error(`Dashboard "${dashboardId}" not found.`);
    }

    await this.runHooks('beforeBackup', { dashboard, options });

    const validation = DashboardValidationEngine.validate(dashboard);
    const serialized = DashboardSerializer.serialize(dashboard);

    const payload = this.buildPayload(serialized, options);
    const checksum = await this.createChecksum(payload);

    const backup = {
      id: this.createBackupId(dashboardId),
      dashboardId,
      type: options.type || 'complete',
      mode: options.mode || 'manual',
      schemaVersion: this.schemaVersion,
      dashboardVersion: dashboard.version || null,
      createdAt: new Date().toISOString(),
      recoveryPoint: options.recoveryPoint || new Date().toISOString(),
      provider: providerName,
      compressed: Boolean(options.compress),
      checksum,
      hash: checksum,
      payload,
      validation,
      metadata: {
        name: options.name || null,
        description: options.description || null,
        tags: Array.isArray(options.tags) ? options.tags : [],
        runtimeSnapshot: Boolean(options.runtimeSnapshot),
        selectivePaths: options.selectivePaths || null
      },
      warnings: [],
      errors: []
    };

    await provider.save(backup);
    this.addToCatalog(backup);
    await this.applyRetentionPolicy(dashboardId, provider);

    await this.runHooks('afterBackup', { dashboard, backup, options });

    return this.createBackupReport(backup);
  }

  async createCompleteBackup(dashboardId, options = {}) {
    return this.createBackup(dashboardId, {
      ...options,
      type: 'complete'
    });
  }

  async createIncrementalBackup(dashboardId, previousBackupId, options = {}) {
    const previousBackup = await this.loadBackup(previousBackupId, options.provider);

    if (!previousBackup) {
      throw new Error(`Previous backup "${previousBackupId}" not found.`);
    }

    return this.createBackup(dashboardId, {
      ...options,
      type: 'incremental',
      previousBackupId
    });
  }

  async createSelectiveBackup(dashboardId, selectivePaths = [], options = {}) {
    if (!Array.isArray(selectivePaths) || selectivePaths.length === 0) {
      throw new Error('Selective backup requires at least one selected path.');
    }

    return this.createBackup(dashboardId, {
      ...options,
      type: 'selective',
      selectivePaths
    });
  }

  async createRuntimeSnapshot(dashboardId, options = {}) {
    const runtimeState = DashboardStateManager.getState(dashboardId);

    return this.createBackup(dashboardId, {
      ...options,
      type: 'snapshot',
      runtimeSnapshot: true,
      runtimeState,
      mode: options.mode || 'runtime'
    });
  }

  async restoreBackup(backupId, options = {}) {
    const backup = await this.loadBackup(backupId, options.provider);

    if (!backup) {
      throw new Error(`Backup "${backupId}" not found.`);
    }

    await this.verifyBackupIntegrity(backup);
    await this.runHooks('beforeRestore', { backup, options });

    const payload = this.extractPayload(backup);
    const importValidation = DashboardImporter.validate
      ? DashboardImporter.validate(payload)
      : { valid: true, warnings: [] };

    if (importValidation.valid === false) {
      throw new Error(`Restore validation failed for backup "${backupId}".`);
    }

    const restoredDashboard = DashboardImporter.import(payload, {
      overwrite: options.overwrite !== false,
      preserveIds: options.preserveIds !== false,
      restoreMode: options.restoreMode || backup.type
    });

    DashboardStateManager.setState(restoredDashboard.id, {
      restoredFromBackupId: backup.id,
      restoredAt: new Date().toISOString(),
      recoveryPoint: backup.recoveryPoint
    });

    WidgetLifecycleManager.refresh?.();
    WidgetCoreRegistry.refresh?.();

    await this.runHooks('afterRestore', {
      backup,
      dashboard: restoredDashboard,
      options
    });

    return this.createRestoreReport(backup, restoredDashboard, importValidation);
  }

  async rollbackToBackup(dashboardId, backupId, options = {}) {
    const backup = await this.loadBackup(backupId, options.provider);

    if (!backup || backup.dashboardId !== dashboardId) {
      throw new Error(`Rollback backup "${backupId}" does not belong to dashboard "${dashboardId}".`);
    }

    return this.restoreBackup(backupId, {
      ...options,
      restoreMode: 'rollback'
    });
  }

  async rollbackSelective(dashboardId, backupId, selectivePaths = [], options = {}) {
    if (!Array.isArray(selectivePaths) || selectivePaths.length === 0) {
      throw new Error('Selective rollback requires at least one selected path.');
    }

    const backup = await this.loadBackup(backupId, options.provider);

    if (!backup || backup.dashboardId !== dashboardId) {
      throw new Error(`Selective rollback backup "${backupId}" is invalid.`);
    }

    return this.restoreBackup(backupId, {
      ...options,
      restoreMode: 'selective-rollback',
      selectivePaths
    });
  }

  async exportBackup(backupId, options = {}) {
    const backup = await this.loadBackup(backupId, options.provider);

    if (!backup) {
      throw new Error(`Backup "${backupId}" not found.`);
    }

    await this.verifyBackupIntegrity(backup);

    return DashboardExporter.export(backup, {
      format: options.format || 'json',
      includeMetadata: true,
      exportType: 'dashboard-backup'
    });
  }

  async importBackup(exportedBackup, options = {}) {
    const provider = this.getProvider(options.provider || this.defaultProvider);

    const backup = typeof exportedBackup === 'string'
      ? JSON.parse(exportedBackup)
      : exportedBackup;

    await this.verifyBackupIntegrity(backup);
    await provider.save(backup);
    this.addToCatalog(backup);

    return this.createBackupReport(backup);
  }

  async loadBackup(backupId, providerName = this.defaultProvider) {
    const provider = this.getProvider(providerName);
    return provider.load(backupId);
  }

  async listBackups(dashboardId = null, providerName = this.defaultProvider) {
    const provider = this.getProvider(providerName);
    const backups = await provider.list();

    return backups
      .filter(backup => !dashboardId || backup.dashboardId === dashboardId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async deleteBackup(backupId, providerName = this.defaultProvider) {
    const provider = this.getProvider(providerName);
    const backup = await provider.load(backupId);

    if (backup) {
      const dashboardCatalog = this.catalog.get(backup.dashboardId) || [];
      this.catalog.set(
        backup.dashboardId,
        dashboardCatalog.filter(item => item.id !== backupId)
      );
    }

    return provider.delete(backupId);
  }

  async verifyBackupIntegrity(backup) {
    if (!backup?.payload || !backup?.checksum) {
      throw new Error('Backup integrity verification failed: missing payload or checksum.');
    }

    const checksum = await this.createChecksum(backup.payload);

    if (checksum !== backup.checksum) {
      throw new Error(`Backup "${backup.id}" checksum mismatch.`);
    }

    if (!this.isSchemaCompatible(backup.schemaVersion)) {
      throw new Error(`Backup schema version "${backup.schemaVersion}" is not compatible.`);
    }

    return true;
  }

  isSchemaCompatible(version) {
    if (!version) return false;

    const [major] = String(version).split('.');
    const [currentMajor] = this.schemaVersion.split('.');

    return Number(major) <= Number(currentMajor);
  }

  buildPayload(serializedDashboard, options) {
    let payload = serializedDashboard;

    if (options.type === 'selective' && Array.isArray(options.selectivePaths)) {
      payload = this.pickPaths(serializedDashboard, options.selectivePaths);
    }

    if (options.runtimeSnapshot && options.runtimeState) {
      payload = {
        ...payload,
        runtimeState: options.runtimeState
      };
    }

    if (options.compress) {
      return this.compress(payload);
    }

    return payload;
  }

  extractPayload(backup) {
    return backup.compressed ? this.decompress(backup.payload) : backup.payload;
  }

  compress(payload) {
    return {
      encoding: 'base64-json',
      data: btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
    };
  }

  decompress(payload) {
    if (payload?.encoding !== 'base64-json') {
      throw new Error('Unsupported backup compression encoding.');
    }

    return JSON.parse(decodeURIComponent(escape(atob(payload.data))));
  }

  pickPaths(source, paths) {
    const result = {};

    for (const path of paths) {
      const value = this.getPath(source, path);

      if (value !== undefined) {
        this.setPath(result, path, value);
      }
    }

    return result;
  }

  getPath(source, path) {
    return path.split('.').reduce((acc, key) => {
      if (acc && Object.prototype.hasOwnProperty.call(acc, key)) {
        return acc[key];
      }

      return undefined;
    }, source);
  }

  setPath(target, path, value) {
    const keys = path.split('.');
    let cursor = target;

    keys.forEach((key, index) => {
      if (index === keys.length - 1) {
        cursor[key] = value;
        return;
      }

      if (!cursor[key]) {
        cursor[key] = {};
      }

      cursor = cursor[key];
    });
  }

  async createChecksum(payload) {
    const text = JSON.stringify(payload);
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);

    return Array.from(new Uint8Array(hashBuffer))
      .map(byte => byte.toString(16).padStart(2, '0'))
      .join('');
  }

  createBackupId(dashboardId) {
    return `backup_${dashboardId}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  addToCatalog(backup) {
    const dashboardCatalog = this.catalog.get(backup.dashboardId) || [];

    dashboardCatalog.push({
      id: backup.id,
      dashboardId: backup.dashboardId,
      type: backup.type,
      mode: backup.mode,
      createdAt: backup.createdAt,
      recoveryPoint: backup.recoveryPoint,
      schemaVersion: backup.schemaVersion,
      provider: backup.provider,
      checksum: backup.checksum,
      metadata: backup.metadata
    });

    this.catalog.set(backup.dashboardId, dashboardCatalog);
  }

  async applyRetentionPolicy(dashboardId, provider) {
    const backups = (await provider.list())
      .filter(backup => backup.dashboardId === dashboardId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const now = Date.now();
    const maxAgeMs = this.retentionPolicy.maxAgeDays * 24 * 60 * 60 * 1000;

    const removable = backups.filter((backup, index) => {
      const isOverLimit = index >= this.retentionPolicy.maxBackupsPerDashboard;
      const isExpired = now - new Date(backup.createdAt).getTime() > maxAgeMs;
      const isManualProtected =
        this.retentionPolicy.preserveManualBackups && backup.mode === 'manual';

      return (isOverLimit || isExpired) && !isManualProtected;
    });

    for (const backup of removable) {
      await provider.delete(backup.id);
    }
  }

  async runHooks(hookName, context) {
    const hooks = this.hooks[hookName] || [];

    for (const hook of hooks) {
      await hook(context);
    }
  }

  getProvider(name) {
    const provider = this.providers.get(name);

    if (!provider) {
      throw new Error(`Storage provider "${name}" is not registered.`);
    }

    return provider;
  }

  createBackupReport(backup) {
    return {
      success: true,
      backupId: backup.id,
      dashboardId: backup.dashboardId,
      type: backup.type,
      mode: backup.mode,
      provider: backup.provider,
      schemaVersion: backup.schemaVersion,
      createdAt: backup.createdAt,
      recoveryPoint: backup.recoveryPoint,
      checksum: backup.checksum,
      validation: backup.validation,
      warnings: backup.warnings,
      errors: backup.errors
    };
  }

  createRestoreReport(backup, dashboard, validation) {
    return {
      success: true,
      backupId: backup.id,
      dashboardId: dashboard.id,
      restoredAt: new Date().toISOString(),
      recoveryPoint: backup.recoveryPoint,
      schemaVersion: backup.schemaVersion,
      validation,
      warnings: validation?.warnings || [],
      errors: []
    };
  }

  getCatalog(dashboardId = null) {
    if (dashboardId) {
      return this.catalog.get(dashboardId) || [];
    }

    return Array.from(this.catalog.values()).flat();
  }

  configureRetentionPolicy(policy = {}) {
    this.retentionPolicy = {
      ...this.retentionPolicy,
      ...policy
    };
  }
}

export default new DashboardBackupManager();