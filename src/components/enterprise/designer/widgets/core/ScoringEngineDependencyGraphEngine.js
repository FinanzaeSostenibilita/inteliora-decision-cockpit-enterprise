/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Scoring Engines - Enterprise Dependency Graph Engine
 *
 * File:
 * src/components/enterprise/scoring/core/ScoringEngineDependencyGraphEngine.js
 */

export class ScoringEngineDependencyGraphEngine {
  constructor({
    telemetry = null,
    monitor = null,
    auditor = null,
    governance = null,
    logger = console,
    cache = null,
    indexer = null,
    extensionRegistry = null,
  } = {}) {
    this.telemetry = telemetry;
    this.monitor = monitor;
    this.auditor = auditor;
    this.governance = governance;
    this.logger = logger;
    this.cache = cache;
    this.indexer = indexer;
    this.extensionRegistry = extensionRegistry;

    this.graphs = new Map();
    this.snapshots = new Map();
    this.checkpoints = new Map();
    this.versions = new Map();

    this.locked = false;
  }

  createGraph(graphId, metadata = {}) {
    this.assertValidId(graphId);

    if (this.graphs.has(graphId)) {
      throw new Error(`Dependency graph already exists: ${graphId}`);
    }

    const graph = {
      id: graphId,
      nodes: new Map(),
      edges: new Map(),
      reverseEdges: new Map(),
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...metadata,
      },
      lifecycle: "created",
    };

    this.graphs.set(graphId, graph);
    this.versions.set(graphId, 1);

    this.audit("graph.created", { graphId });
    this.emitTelemetry("graph.created", { graphId });

    return graph;
  }

  getGraph(graphId) {
    const graph = this.graphs.get(graphId);

    if (!graph) {
      throw new Error(`Dependency graph not found: ${graphId}`);
    }

    return graph;
  }

  deleteGraph(graphId) {
    this.getGraph(graphId);

    this.graphs.delete(graphId);
    this.snapshots.delete(graphId);
    this.checkpoints.delete(graphId);
    this.versions.delete(graphId);

    this.audit("graph.deleted", { graphId });
    this.emitTelemetry("graph.deleted", { graphId });

    return true;
  }

  activateGraph(graphId) {
    const graph = this.getGraph(graphId);
    graph.lifecycle = "active";
    this.touch(graphId);
    return graph;
  }

  suspendGraph(graphId) {
    const graph = this.getGraph(graphId);
    graph.lifecycle = "suspended";
    this.touch(graphId);
    return graph;
  }

  registerNode(graphId, nodeId, payload = {}, metadata = {}) {
    this.assertValidId(nodeId);

    const graph = this.getGraph(graphId);

    if (graph.nodes.has(nodeId)) {
      throw new Error(`Node already exists in graph ${graphId}: ${nodeId}`);
    }

    graph.nodes.set(nodeId, {
      id: nodeId,
      payload,
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...metadata,
      },
    });

    graph.edges.set(nodeId, new Set());
    graph.reverseEdges.set(nodeId, new Set());

    this.touch(graphId);
    this.reindex(graphId);

    return graph.nodes.get(nodeId);
  }

  removeNode(graphId, nodeId) {
    const graph = this.getGraph(graphId);
    this.assertNode(graph, nodeId);

    for (const dependency of graph.edges.get(nodeId)) {
      graph.reverseEdges.get(dependency).delete(nodeId);
    }

    for (const dependent of graph.reverseEdges.get(nodeId)) {
      graph.edges.get(dependent).delete(nodeId);
    }

    graph.nodes.delete(nodeId);
    graph.edges.delete(nodeId);
    graph.reverseEdges.delete(nodeId);

    this.touch(graphId);
    this.reindex(graphId);

    return true;
  }

  addDependency(graphId, fromNodeId, toNodeId, metadata = {}) {
    const graph = this.getGraph(graphId);

    this.assertNode(graph, fromNodeId);
    this.assertNode(graph, toNodeId);

    if (fromNodeId === toNodeId) {
      throw new Error(`Self dependency is not allowed: ${fromNodeId}`);
    }

    graph.edges.get(fromNodeId).add(toNodeId);
    graph.reverseEdges.get(toNodeId).add(fromNodeId);

    if (this.hasCycle(graph)) {
      graph.edges.get(fromNodeId).delete(toNodeId);
      graph.reverseEdges.get(toNodeId).delete(fromNodeId);
      throw new Error(`Circular dependency prevented: ${fromNodeId} -> ${toNodeId}`);
    }

    const edgeKey = this.edgeKey(fromNodeId, toNodeId);
    graph.metadata.edges = graph.metadata.edges || {};
    graph.metadata.edges[edgeKey] = {
      createdAt: new Date().toISOString(),
      ...metadata,
    };

    this.touch(graphId);
    this.reindex(graphId);

    return { from: fromNodeId, to: toNodeId, metadata: graph.metadata.edges[edgeKey] };
  }

  removeDependency(graphId, fromNodeId, toNodeId) {
    const graph = this.getGraph(graphId);

    this.assertNode(graph, fromNodeId);
    this.assertNode(graph, toNodeId);

    graph.edges.get(fromNodeId).delete(toNodeId);
    graph.reverseEdges.get(toNodeId).delete(fromNodeId);

    if (graph.metadata.edges) {
      delete graph.metadata.edges[this.edgeKey(fromNodeId, toNodeId)];
    }

    this.touch(graphId);
    this.reindex(graphId);

    return true;
  }

  discoverDependencies(graphId, resolver) {
    if (typeof resolver !== "function") {
      throw new Error("Dependency resolver must be a function");
    }

    const graph = this.getGraph(graphId);
    const discovered = [];

    for (const node of graph.nodes.values()) {
      const dependencies = resolver(node, graph) || [];

      for (const dependencyId of dependencies) {
        if (!graph.nodes.has(dependencyId)) {
          throw new Error(`Discovered dependency does not exist: ${dependencyId}`);
        }

        this.addDependency(graphId, node.id, dependencyId, {
          discovered: true,
        });

        discovered.push({ from: node.id, to: dependencyId });
      }
    }

    return discovered;
  }

  resolveDependencies(graphId, nodeId) {
    const graph = this.getGraph(graphId);
    this.assertNode(graph, nodeId);

    return [...graph.edges.get(nodeId)].map((id) => graph.nodes.get(id));
  }

  resolveDependents(graphId, nodeId) {
    const graph = this.getGraph(graphId);
    this.assertNode(graph, nodeId);

    return [...graph.reverseEdges.get(nodeId)].map((id) => graph.nodes.get(id));
  }

  getTransitiveDependencies(graphId, nodeId) {
    const graph = this.getGraph(graphId);
    this.assertNode(graph, nodeId);

    const visited = new Set();

    const visit = (current) => {
      for (const next of graph.edges.get(current)) {
        if (!visited.has(next)) {
          visited.add(next);
          visit(next);
        }
      }
    };

    visit(nodeId);

    return [...visited].map((id) => graph.nodes.get(id));
  }

  getTransitiveDependents(graphId, nodeId) {
    const graph = this.getGraph(graphId);
    this.assertNode(graph, nodeId);

    const visited = new Set();

    const visit = (current) => {
      for (const next of graph.reverseEdges.get(current)) {
        if (!visited.has(next)) {
          visited.add(next);
          visit(next);
        }
      }
    };

    visit(nodeId);

    return [...visited].map((id) => graph.nodes.get(id));
  }

  analyzeImpact(graphId, nodeId) {
    const directDependents = this.resolveDependents(graphId, nodeId);
    const transitiveDependents = this.getTransitiveDependents(graphId, nodeId);

    return {
      nodeId,
      directImpactCount: directDependents.length,
      transitiveImpactCount: transitiveDependents.length,
      directDependents,
      transitiveDependents,
      severity:
        transitiveDependents.length > 20
          ? "critical"
          : transitiveDependents.length > 10
            ? "high"
            : transitiveDependents.length > 3
              ? "medium"
              : "low",
    };
  }

  topologicalSort(graphId) {
    const graph = this.getGraph(graphId);
    const inDegree = new Map();

    for (const nodeId of graph.nodes.keys()) {
      inDegree.set(nodeId, 0);
    }

    for (const dependencies of graph.edges.values()) {
      for (const dependency of dependencies) {
        inDegree.set(dependency, inDegree.get(dependency) + 1);
      }
    }

    const queue = [...inDegree.entries()]
      .filter(([, degree]) => degree === 0)
      .map(([nodeId]) => nodeId);

    const ordered = [];

    while (queue.length > 0) {
      const current = queue.shift();
      ordered.push(current);

      for (const dependency of graph.edges.get(current)) {
        inDegree.set(dependency, inDegree.get(dependency) - 1);

        if (inDegree.get(dependency) === 0) {
          queue.push(dependency);
        }
      }
    }

    if (ordered.length !== graph.nodes.size) {
      throw new Error(`Graph contains a cycle: ${graphId}`);
    }

    return ordered.map((id) => graph.nodes.get(id));
  }

  validateGraph(graphId) {
    const graph = this.getGraph(graphId);
    const cycles = this.hasCycle(graph);
    const orphanNodes = [];

    for (const nodeId of graph.nodes.keys()) {
      const hasDependencies = graph.edges.get(nodeId).size > 0;
      const hasDependents = graph.reverseEdges.get(nodeId).size > 0;

      if (!hasDependencies && !hasDependents) {
        orphanNodes.push(nodeId);
      }
    }

    return {
      graphId,
      valid: !cycles,
      hasCycles: cycles,
      orphanNodes,
      nodeCount: graph.nodes.size,
      edgeCount: this.countEdges(graph),
    };
  }

  analyzeStronglyConnectedComponents(graphId) {
    const graph = this.getGraph(graphId);
    const indexState = { index: 0 };
    const stack = [];
    const indices = new Map();
    const lowLinks = new Map();
    const onStack = new Set();
    const components = [];

    const strongConnect = (nodeId) => {
      indices.set(nodeId, indexState.index);
      lowLinks.set(nodeId, indexState.index);
      indexState.index += 1;

      stack.push(nodeId);
      onStack.add(nodeId);

      for (const dependency of graph.edges.get(nodeId)) {
        if (!indices.has(dependency)) {
          strongConnect(dependency);
          lowLinks.set(nodeId, Math.min(lowLinks.get(nodeId), lowLinks.get(dependency)));
        } else if (onStack.has(dependency)) {
          lowLinks.set(nodeId, Math.min(lowLinks.get(nodeId), indices.get(dependency)));
        }
      }

      if (lowLinks.get(nodeId) === indices.get(nodeId)) {
        const component = [];
        let current;

        do {
          current = stack.pop();
          onStack.delete(current);
          component.push(current);
        } while (current !== nodeId);

        components.push(component);
      }
    };

    for (const nodeId of graph.nodes.keys()) {
      if (!indices.has(nodeId)) {
        strongConnect(nodeId);
      }
    }

    return components;
  }

  traverseDepthFirst(graphId, startNodeId, visitor) {
    const graph = this.getGraph(graphId);
    this.assertNode(graph, startNodeId);

    const visited = new Set();

    const visit = (nodeId) => {
      if (visited.has(nodeId)) return;

      visited.add(nodeId);

      if (visitor) {
        visitor(graph.nodes.get(nodeId));
      }

      for (const dependency of graph.edges.get(nodeId)) {
        visit(dependency);
      }
    };

    visit(startNodeId);

    return [...visited].map((id) => graph.nodes.get(id));
  }

  traverseBreadthFirst(graphId, startNodeId, visitor) {
    const graph = this.getGraph(graphId);
    this.assertNode(graph, startNodeId);

    const visited = new Set();
    const queue = [startNodeId];

    while (queue.length > 0) {
      const nodeId = queue.shift();

      if (visited.has(nodeId)) continue;

      visited.add(nodeId);

      if (visitor) {
        visitor(graph.nodes.get(nodeId));
      }

      for (const dependency of graph.edges.get(nodeId)) {
        queue.push(dependency);
      }
    }

    return [...visited].map((id) => graph.nodes.get(id));
  }

  serializeGraph(graphId) {
    const graph = this.getGraph(graphId);

    return JSON.stringify({
      id: graph.id,
      lifecycle: graph.lifecycle,
      metadata: graph.metadata,
      nodes: [...graph.nodes.values()],
      edges: [...graph.edges.entries()].map(([from, targets]) => ({
        from,
        to: [...targets],
      })),
      version: this.versions.get(graphId),
    });
  }

  deserializeGraph(serialized) {
    const data = typeof serialized === "string" ? JSON.parse(serialized) : serialized;

    const graph = this.createGraph(data.id, data.metadata);
    graph.lifecycle = data.lifecycle || "created";

    for (const node of data.nodes || []) {
      this.registerNode(data.id, node.id, node.payload, node.metadata);
    }

    for (const edge of data.edges || []) {
      for (const target of edge.to || []) {
        this.addDependency(data.id, edge.from, target);
      }
    }

    this.versions.set(data.id, data.version || 1);

    return this.getGraph(data.id);
  }

  createSnapshot(graphId, label = "snapshot") {
    const serialized = this.serializeGraph(graphId);

    const snapshot = {
      id: `${graphId}:${label}:${Date.now()}`,
      graphId,
      label,
      createdAt: new Date().toISOString(),
      version: this.versions.get(graphId),
      data: serialized,
    };

    if (!this.snapshots.has(graphId)) {
      this.snapshots.set(graphId, []);
    }

    this.snapshots.get(graphId).push(snapshot);

    return snapshot;
  }

  createCheckpoint(graphId, label = "checkpoint") {
    const checkpoint = this.createSnapshot(graphId, label);

    if (!this.checkpoints.has(graphId)) {
      this.checkpoints.set(graphId, []);
    }

    this.checkpoints.get(graphId).push(checkpoint);

    return checkpoint;
  }

  restoreSnapshot(snapshot) {
    if (!snapshot || !snapshot.data) {
      throw new Error("Invalid dependency graph snapshot");
    }

    if (this.graphs.has(snapshot.graphId)) {
      this.deleteGraph(snapshot.graphId);
    }

    return this.deserializeGraph(snapshot.data);
  }

  query(graphId, predicate) {
    if (typeof predicate !== "function") {
      throw new Error("Query predicate must be a function");
    }

    const graph = this.getGraph(graphId);

    return [...graph.nodes.values()].filter((node) => predicate(node, graph));
  }

  search(graphId, term) {
    const graph = this.getGraph(graphId);
    const value = String(term).toLowerCase();

    return [...graph.nodes.values()].filter((node) => {
      return (
        node.id.toLowerCase().includes(value) ||
        JSON.stringify(node.metadata).toLowerCase().includes(value) ||
        JSON.stringify(node.payload).toLowerCase().includes(value)
      );
    });
  }

  analyzeHealth(graphId) {
    const validation = this.validateGraph(graphId);

    return {
      ...validation,
      status: validation.valid ? "healthy" : "unhealthy",
      diagnostics: this.diagnose(graphId),
    };
  }

  diagnose(graphId) {
    const graph = this.getGraph(graphId);

    return {
      graphId,
      lifecycle: graph.lifecycle,
      nodeCount: graph.nodes.size,
      edgeCount: this.countEdges(graph),
      version: this.versions.get(graphId),
      cacheEnabled: Boolean(this.cache),
      indexingEnabled: Boolean(this.indexer),
      telemetryEnabled: Boolean(this.telemetry),
      monitoringEnabled: Boolean(this.monitor),
      auditEnabled: Boolean(this.auditor),
      governanceEnabled: Boolean(this.governance),
    };
  }

  optimize(graphId) {
    const graph = this.getGraph(graphId);

    for (const [nodeId, dependencies] of graph.edges.entries()) {
      graph.edges.set(nodeId, new Set([...dependencies]));
    }

    for (const [nodeId, dependents] of graph.reverseEdges.entries()) {
      graph.reverseEdges.set(nodeId, new Set([...dependents]));
    }

    this.touch(graphId);
    this.reindex(graphId);

    return {
      graphId,
      optimized: true,
      nodeCount: graph.nodes.size,
      edgeCount: this.countEdges(graph),
    };
  }

  mapExecutionDependencies(graphId) {
    return this.topologicalSort(graphId).map((node, index) => ({
      executionOrder: index,
      nodeId: node.id,
      dependencies: this.resolveDependencies(graphId, node.id).map((item) => item.id),
    }));
  }

  mapPipelineDependencies(graphId) {
    return this.mapExecutionDependencies(graphId);
  }

  mapOrchestrationDependencies(graphId) {
    return this.mapExecutionDependencies(graphId);
  }

  propagateMetadata(graphId, sourceNodeId, metadata = {}) {
    const impacted = this.getTransitiveDependents(graphId, sourceNodeId);

    for (const node of impacted) {
      node.metadata = {
        ...node.metadata,
        propagated: {
          ...(node.metadata.propagated || {}),
          ...metadata,
          sourceNodeId,
          propagatedAt: new Date().toISOString(),
        },
      };
    }

    this.touch(graphId);

    return impacted;
  }

  registerExtension(name, extension) {
    this.assertValidId(name);

    if (!this.extensionRegistry) {
      this.extensionRegistry = new Map();
    }

    this.extensionRegistry.set(name, extension);

    return { name, registered: true };
  }

  executeExtension(name, context = {}) {
    if (!this.extensionRegistry || !this.extensionRegistry.has(name)) {
      throw new Error(`Dependency graph extension not found: ${name}`);
    }

    const extension = this.extensionRegistry.get(name);

    if (typeof extension !== "function") {
      throw new Error(`Dependency graph extension is not executable: ${name}`);
    }

    return extension({
      engine: this,
      ...context,
    });
  }

  hasCycle(graph) {
    const visited = new Set();
    const recursionStack = new Set();

    const visit = (nodeId) => {
      if (recursionStack.has(nodeId)) return true;
      if (visited.has(nodeId)) return false;

      visited.add(nodeId);
      recursionStack.add(nodeId);

      for (const dependency of graph.edges.get(nodeId) || []) {
        if (visit(dependency)) return true;
      }

      recursionStack.delete(nodeId);
      return false;
    };

    for (const nodeId of graph.nodes.keys()) {
      if (visit(nodeId)) return true;
    }

    return false;
  }

  countEdges(graph) {
    let total = 0;

    for (const dependencies of graph.edges.values()) {
      total += dependencies.size;
    }

    return total;
  }

  edgeKey(from, to) {
    return `${from}::${to}`;
  }

  touch(graphId) {
    const graph = this.getGraph(graphId);

    graph.metadata.updatedAt = new Date().toISOString();
    this.versions.set(graphId, (this.versions.get(graphId) || 0) + 1);

    this.emitMonitoring("graph.updated", { graphId });
  }

  reindex(graphId) {
    if (this.indexer && typeof this.indexer.index === "function") {
      this.indexer.index(this.getGraph(graphId));
    }
  }

  audit(event, payload) {
    if (this.auditor && typeof this.auditor.record === "function") {
      this.auditor.record(event, payload);
    }
  }

  emitTelemetry(event, payload) {
    if (this.telemetry && typeof this.telemetry.emit === "function") {
      this.telemetry.emit(event, payload);
    }
  }

  emitMonitoring(event, payload) {
    if (this.monitor && typeof this.monitor.emit === "function") {
      this.monitor.emit(event, payload);
    }
  }

  assertValidId(id) {
    if (!id || typeof id !== "string") {
      throw new Error("A valid string id is required");
    }
  }

  assertNode(graph, nodeId) {
    if (!graph.nodes.has(nodeId)) {
      throw new Error(`Node not found in graph ${graph.id}: ${nodeId}`);
    }
  }
}

export default ScoringEngineDependencyGraphEngine;