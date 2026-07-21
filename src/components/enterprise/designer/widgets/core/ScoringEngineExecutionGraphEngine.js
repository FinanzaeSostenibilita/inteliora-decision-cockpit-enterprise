/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * ScoringEngineExecutionGraphEngine.js
 */

export default class ScoringEngineExecutionGraphEngine {
  constructor({
    logger = console,
    telemetry = null,
    audit = null,
    governance = null,
    diagnostics = null,
    health = null,
    cache = null,
    clock = () => new Date(),
  } = {}) {
    this.logger = logger;
    this.telemetry = telemetry;
    this.audit = audit;
    this.governance = governance;
    this.diagnostics = diagnostics;
    this.health = health;
    this.cache = cache;
    this.clock = clock;

    this.graphs = new Map();
    this.nodes = new Map();
    this.edges = new Map();
    this.snapshots = new Map();
    this.checkpoints = new Map();
    this.extensions = new Map();

    Object.freeze(this);
  }

  registerExtension(name, extension) {
    this.#assertString(name, "extension name");
    this.#assertObject(extension, "extension");

    this.extensions.set(name, extension);
    return this.#event("extension.registered", { name });
  }

  registerGraph(graphDefinition) {
    const graph = this.#normalizeGraph(graphDefinition);
    this.#validateGraph(graph);

    this.graphs.set(graph.id, graph);

    for (const node of graph.nodes.values()) {
      this.nodes.set(`${graph.id}:${node.id}`, node);
    }

    for (const edge of graph.edges.values()) {
      this.edges.set(`${graph.id}:${edge.id}`, edge);
    }

    this.#cacheSet(`graph:${graph.id}`, graph);
    this.#event("graph.registered", { graphId: graph.id, version: graph.version });

    return graph;
  }

  getGraph(graphId) {
    this.#assertString(graphId, "graphId");
    return this.graphs.get(graphId) || this.#cacheGet(`graph:${graphId}`) || null;
  }

  unregisterGraph(graphId) {
    this.#assertString(graphId, "graphId");

    const graph = this.getGraph(graphId);
    if (!graph) return false;

    for (const node of graph.nodes.values()) {
      this.nodes.delete(`${graphId}:${node.id}`);
    }

    for (const edge of graph.edges.values()) {
      this.edges.delete(`${graphId}:${edge.id}`);
    }

    this.graphs.delete(graphId);
    this.#cacheDelete(`graph:${graphId}`);

    this.#event("graph.unregistered", { graphId });
    return true;
  }

  buildGraph({ id, name, version = "1.0.0", nodes = [], edges = [], metadata = {} }) {
    return this.registerGraph({ id, name, version, nodes, edges, metadata });
  }

  createExecutionPlan(graphId, options = {}) {
    const graph = this.#requireGraph(graphId);
    this.#validateGraph(graph);

    const sortedNodes = this.#topologicalSort(graph);
    const stages = this.#buildParallelStages(graph, sortedNodes);
    const sequentialPlan = sortedNodes.map((node) => node.id);

    const plan = Object.freeze({
      id: this.#id("plan"),
      graphId,
      graphVersion: graph.version,
      createdAt: this.clock().toISOString(),
      sequentialPlan,
      parallelPlan: stages,
      conditionalPaths: this.#resolveConditionalPaths(graph),
      rollbackPaths: this.#resolveRollbackPaths(graph),
      metadata: Object.freeze({
        ...graph.metadata,
        ...options.metadata,
      }),
    });

    this.#event("graph.executionPlan.created", {
      graphId,
      planId: plan.id,
      nodes: sequentialPlan.length,
      stages: stages.length,
    });

    return plan;
  }

  traverse(graphId, visitor, strategy = "topological") {
    const graph = this.#requireGraph(graphId);
    this.#assertFunction(visitor, "visitor");

    const nodes =
      strategy === "topological"
        ? this.#topologicalSort(graph)
        : Array.from(graph.nodes.values());

    const results = [];

    for (const node of nodes) {
      results.push(visitor(node, graph));
    }

    return results;
  }

  createSnapshot(graphId, state = {}) {
    const graph = this.#requireGraph(graphId);

    const snapshot = Object.freeze({
      id: this.#id("snapshot"),
      graphId,
      graphVersion: graph.version,
      createdAt: this.clock().toISOString(),
      state: this.#deepFreeze(this.#clone(state)),
      metadata: graph.metadata,
    });

    this.snapshots.set(snapshot.id, snapshot);
    this.#event("graph.snapshot.created", { graphId, snapshotId: snapshot.id });

    return snapshot;
  }

  createCheckpoint(graphId, executionId, state = {}) {
    this.#assertString(executionId, "executionId");
    const graph = this.#requireGraph(graphId);

    const checkpoint = Object.freeze({
      id: this.#id("checkpoint"),
      graphId,
      graphVersion: graph.version,
      executionId,
      createdAt: this.clock().toISOString(),
      state: this.#deepFreeze(this.#clone(state)),
    });

    this.checkpoints.set(checkpoint.id, checkpoint);
    this.#event("graph.checkpoint.created", {
      graphId,
      executionId,
      checkpointId: checkpoint.id,
    });

    return checkpoint;
  }

  serializeGraph(graphId) {
    const graph = this.#requireGraph(graphId);

    return JSON.stringify({
      id: graph.id,
      name: graph.name,
      version: graph.version,
      metadata: graph.metadata,
      nodes: Array.from(graph.nodes.values()),
      edges: Array.from(graph.edges.values()),
    });
  }

  deserializeGraph(serializedGraph) {
    this.#assertString(serializedGraph, "serializedGraph");

    const parsed = JSON.parse(serializedGraph);
    return this.registerGraph(parsed);
  }

  optimizeGraph(graphId, options = {}) {
    const graph = this.#requireGraph(graphId);

    const reachableNodeIds = this.#reachableNodes(graph);
    const optimizedNodes = Array.from(graph.nodes.values()).filter((node) =>
      reachableNodeIds.has(node.id)
    );

    const optimizedEdges = Array.from(graph.edges.values()).filter(
      (edge) => reachableNodeIds.has(edge.from) && reachableNodeIds.has(edge.to)
    );

    return this.registerGraph({
      id: options.id || `${graph.id}:optimized`,
      name: options.name || `${graph.name} Optimized`,
      version: options.version || graph.version,
      metadata: {
        ...graph.metadata,
        optimizedFrom: graph.id,
        optimizedAt: this.clock().toISOString(),
      },
      nodes: optimizedNodes,
      edges: optimizedEdges,
    });
  }

  validateGraph(graphOrId) {
    const graph = typeof graphOrId === "string" ? this.#requireGraph(graphOrId) : this.#normalizeGraph(graphOrId);
    this.#validateGraph(graph);
    return true;
  }

  generateDynamicGraph(baseGraphId, mutationFn, options = {}) {
    const baseGraph = this.#requireGraph(baseGraphId);
    this.#assertFunction(mutationFn, "mutationFn");

    const mutableGraph = {
      id: options.id || `${baseGraph.id}:dynamic:${Date.now()}`,
      name: options.name || `${baseGraph.name} Dynamic`,
      version: options.version || baseGraph.version,
      metadata: { ...baseGraph.metadata, dynamic: true },
      nodes: Array.from(baseGraph.nodes.values()).map((node) => ({ ...node })),
      edges: Array.from(baseGraph.edges.values()).map((edge) => ({ ...edge })),
    };

    const generated = mutationFn(mutableGraph);
    return this.registerGraph(generated || mutableGraph);
  }

  #normalizeGraph(definition) {
    this.#assertObject(definition, "graph definition");
    this.#assertString(definition.id, "graph id");

    const nodes = new Map();
    const edges = new Map();

    for (const node of definition.nodes || []) {
      this.#assertString(node.id, "node id");

      nodes.set(
        node.id,
        Object.freeze({
          id: node.id,
          type: node.type || "scoring.execution.node",
          handler: node.handler || null,
          dependencies: Object.freeze([...(node.dependencies || [])]),
          condition: node.condition || null,
          metadata: Object.freeze({ ...(node.metadata || {}) }),
        })
      );
    }

    for (const edge of definition.edges || []) {
      this.#assertString(edge.from, "edge.from");
      this.#assertString(edge.to, "edge.to");

      const edgeId = edge.id || `${edge.from}->${edge.to}`;

      edges.set(
        edgeId,
        Object.freeze({
          id: edgeId,
          from: edge.from,
          to: edge.to,
          type: edge.type || "dependency",
          condition: edge.condition || null,
          metadata: Object.freeze({ ...(edge.metadata || {}) }),
        })
      );
    }

    return Object.freeze({
      id: definition.id,
      name: definition.name || definition.id,
      version: definition.version || "1.0.0",
      metadata: Object.freeze({ ...(definition.metadata || {}) }),
      nodes,
      edges,
      createdAt: definition.createdAt || this.clock().toISOString(),
    });
  }

  #validateGraph(graph) {
    const nodeIds = new Set(graph.nodes.keys());

    for (const edge of graph.edges.values()) {
      if (!nodeIds.has(edge.from)) {
        throw new Error(`Invalid graph "${graph.id}": edge "${edge.id}" references missing source node "${edge.from}".`);
      }

      if (!nodeIds.has(edge.to)) {
        throw new Error(`Invalid graph "${graph.id}": edge "${edge.id}" references missing target node "${edge.to}".`);
      }
    }

    for (const node of graph.nodes.values()) {
      for (const dependency of node.dependencies) {
        if (!nodeIds.has(dependency)) {
          throw new Error(`Invalid graph "${graph.id}": node "${node.id}" depends on missing node "${dependency}".`);
        }
      }
    }

    this.#topologicalSort(graph);
    return true;
  }

  #topologicalSort(graph) {
    const inDegree = new Map();
    const adjacency = new Map();

    for (const nodeId of graph.nodes.keys()) {
      inDegree.set(nodeId, 0);
      adjacency.set(nodeId, new Set());
    }

    for (const edge of graph.edges.values()) {
      adjacency.get(edge.from).add(edge.to);
      inDegree.set(edge.to, inDegree.get(edge.to) + 1);
    }

    for (const node of graph.nodes.values()) {
      for (const dependency of node.dependencies) {
        adjacency.get(dependency).add(node.id);
        inDegree.set(node.id, inDegree.get(node.id) + 1);
      }
    }

    const queue = Array.from(inDegree.entries())
      .filter(([, degree]) => degree === 0)
      .map(([nodeId]) => nodeId);

    const sorted = [];

    while (queue.length > 0) {
      const nodeId = queue.shift();
      sorted.push(graph.nodes.get(nodeId));

      for (const next of adjacency.get(nodeId)) {
        inDegree.set(next, inDegree.get(next) - 1);

        if (inDegree.get(next) === 0) {
          queue.push(next);
        }
      }
    }

    if (sorted.length !== graph.nodes.size) {
      throw new Error(`Invalid graph "${graph.id}": cycle detected. Execution graph must be a DAG.`);
    }

    return sorted;
  }

  #buildParallelStages(graph, sortedNodes) {
    const dependencyMap = new Map();

    for (const node of sortedNodes) {
      dependencyMap.set(node.id, new Set(node.dependencies));
    }

    for (const edge of graph.edges.values()) {
      if (!dependencyMap.has(edge.to)) dependencyMap.set(edge.to, new Set());
      dependencyMap.get(edge.to).add(edge.from);
    }

    const completed = new Set();
    const remaining = new Set(sortedNodes.map((node) => node.id));
    const stages = [];

    while (remaining.size > 0) {
      const stage = Array.from(remaining).filter((nodeId) =>
        Array.from(dependencyMap.get(nodeId) || []).every((dependency) =>
          completed.has(dependency)
        )
      );

      if (stage.length === 0) {
        throw new Error(`Unable to create parallel execution plan for graph "${graph.id}".`);
      }

      stages.push(Object.freeze(stage));
      stage.forEach((nodeId) => {
        remaining.delete(nodeId);
        completed.add(nodeId);
      });
    }

    return Object.freeze(stages);
  }

  #resolveConditionalPaths(graph) {
    return Object.freeze(
      Array.from(graph.edges.values())
        .filter((edge) => edge.condition)
        .map((edge) =>
          Object.freeze({
            edgeId: edge.id,
            from: edge.from,
            to: edge.to,
            condition: edge.condition,
          })
        )
    );
  }

  #resolveRollbackPaths(graph) {
    return Object.freeze(
      Array.from(graph.nodes.values())
        .filter((node) => node.metadata.rollbackTo)
        .map((node) =>
          Object.freeze({
            nodeId: node.id,
            rollbackTo: node.metadata.rollbackTo,
          })
        )
    );
  }

  #reachableNodes(graph) {
    const incoming = new Map();
    const adjacency = new Map();

    for (const nodeId of graph.nodes.keys()) {
      incoming.set(nodeId, 0);
      adjacency.set(nodeId, []);
    }

    for (const edge of graph.edges.values()) {
      incoming.set(edge.to, incoming.get(edge.to) + 1);
      adjacency.get(edge.from).push(edge.to);
    }

    const roots = Array.from(incoming.entries())
      .filter(([, count]) => count === 0)
      .map(([nodeId]) => nodeId);

    const visited = new Set();
    const stack = [...roots];

    while (stack.length > 0) {
      const nodeId = stack.pop();
      if (visited.has(nodeId)) continue;

      visited.add(nodeId);
      for (const next of adjacency.get(nodeId) || []) {
        stack.push(next);
      }
    }

    return visited;
  }

  #requireGraph(graphId) {
    const graph = this.getGraph(graphId);
    if (!graph) throw new Error(`Execution graph not found: ${graphId}`);
    return graph;
  }

  #cacheSet(key, value) {
    if (this.cache?.set) this.cache.set(key, value);
  }

  #cacheGet(key) {
    return this.cache?.get ? this.cache.get(key) : null;
  }

  #cacheDelete(key) {
    if (this.cache?.delete) this.cache.delete(key);
  }

  #event(type, payload) {
    const event = Object.freeze({
      type,
      payload: Object.freeze({ ...payload }),
      timestamp: this.clock().toISOString(),
    });

    this.telemetry?.track?.(event);
    this.audit?.record?.(event);
    this.diagnostics?.record?.(event);
    this.health?.signal?.(event);

    return event;
  }

  #id(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #deepFreeze(value) {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
      Object.freeze(value);
      for (const key of Object.keys(value)) {
        this.#deepFreeze(value[key]);
      }
    }
    return value;
  }

  #assertString(value, name) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new TypeError(`${name} must be a non-empty string.`);
    }
  }

  #assertObject(value, name) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new TypeError(`${name} must be an object.`);
    }
  }

  #assertFunction(value, name) {
    if (typeof value !== "function") {
      throw new TypeError(`${name} must be a function.`);
    }
  }
}