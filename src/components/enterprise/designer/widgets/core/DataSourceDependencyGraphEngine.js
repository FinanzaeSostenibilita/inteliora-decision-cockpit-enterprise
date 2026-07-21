/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer Core
 *
 * DataSourceDependencyGraphEngine
 *
 * Enterprise immutable dependency graph engine for datasource pipelines.
 */

export class DataSourceDependencyGraphEngine {
  constructor({
    eventBus = null,
    auditManager = null,
    telemetryManager = null,
    metricsManager = null,
    pluginManager = null,
    logger = console,
    clock = () => new Date()
  } = {}) {
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.telemetryManager = telemetryManager;
    this.metricsManager = metricsManager;
    this.pluginManager = pluginManager;
    this.logger = logger;
    this.clock = clock;

    this.graphs = new Map();
    this.plugins = new Map();
  }

  createGraph({ graphId, metadata = {}, context = {} }) {
    this.#assertString(graphId, "graphId");

    if (this.graphs.has(graphId)) {
      throw new Error(`Dependency graph already exists: ${graphId}`);
    }

    const graph = this.#freezeGraph({
      id: graphId,
      version: 1,
      nodes: new Map(),
      edges: new Map(),
      reverseEdges: new Map(),
      metadata: this.#freezeObject({
        ...metadata,
        createdAt: this.clock().toISOString(),
        updatedAt: this.clock().toISOString()
      }),
      context: this.#freezeObject(context),
      metrics: this.#initialMetrics()
    });

    this.graphs.set(graphId, graph);
    this.#emit("dependencyGraph.created", { graphId });
    this.#audit("CREATE_GRAPH", { graphId });

    return graph;
  }

  getGraph(graphId) {
    this.#assertString(graphId, "graphId");

    const graph = this.graphs.get(graphId);

    if (!graph) {
      throw new Error(`Dependency graph not found: ${graphId}`);
    }

    return graph;
  }

  registerNode(graphId, nodeDefinition) {
    const graph = this.getGraph(graphId);
    const node = this.#normalizeNode(nodeDefinition);

    if (graph.nodes.has(node.id)) {
      throw new Error(`Dependency node already exists: ${node.id}`);
    }

    const nodes = new Map(graph.nodes);
    const edges = new Map(graph.edges);
    const reverseEdges = new Map(graph.reverseEdges);

    nodes.set(node.id, node);
    edges.set(node.id, new Set());
    reverseEdges.set(node.id, new Set());

    const nextGraph = this.#nextGraph(graph, {
      nodes,
      edges,
      reverseEdges,
      reason: "REGISTER_NODE"
    });

    this.graphs.set(graphId, nextGraph);
    this.#emit("dependencyGraph.nodeRegistered", { graphId, nodeId: node.id });
    this.#audit("REGISTER_NODE", { graphId, nodeId: node.id });

    return nextGraph;
  }

  registerDependency(graphId, { from, to, type = "hard", metadata = {} }) {
    const graph = this.getGraph(graphId);

    this.#assertNodeExists(graph, from);
    this.#assertNodeExists(graph, to);

    if (from === to) {
      throw new Error(`Self dependency is not allowed: ${from}`);
    }

    const edges = this.#cloneEdgeMap(graph.edges);
    const reverseEdges = this.#cloneEdgeMap(graph.reverseEdges);

    edges.get(from).add(to);
    reverseEdges.get(to).add(from);

    const candidate = this.#nextGraph(graph, {
      edges,
      reverseEdges,
      reason: "REGISTER_DEPENDENCY",
      edgeMetadata: {
        from,
        to,
        type,
        metadata: this.#freezeObject(metadata)
      }
    });

    this.validateGraph(candidate);

    const optimized = this.optimizeGraph(candidate);

    this.graphs.set(graphId, optimized);
    this.#emit("dependencyGraph.dependencyRegistered", { graphId, from, to, type });
    this.#audit("REGISTER_DEPENDENCY", { graphId, from, to, type });

    return optimized;
  }

  removeDependency(graphId, { from, to }) {
    const graph = this.getGraph(graphId);

    this.#assertNodeExists(graph, from);
    this.#assertNodeExists(graph, to);

    const edges = this.#cloneEdgeMap(graph.edges);
    const reverseEdges = this.#cloneEdgeMap(graph.reverseEdges);

    edges.get(from).delete(to);
    reverseEdges.get(to).delete(from);

    const nextGraph = this.#nextGraph(graph, {
      edges,
      reverseEdges,
      reason: "REMOVE_DEPENDENCY"
    });

    this.graphs.set(graphId, nextGraph);
    this.#emit("dependencyGraph.dependencyRemoved", { graphId, from, to });
    this.#audit("REMOVE_DEPENDENCY", { graphId, from, to });

    return nextGraph;
  }

  resolveDependencies(graphId, nodeId) {
    const graph = this.getGraph(graphId);
    this.#assertNodeExists(graph, nodeId);

    return this.#freezeObject({
      nodeId,
      direct: Object.freeze([...graph.edges.get(nodeId)]),
      transitive: Object.freeze(this.getTransitiveDependencies(graphId, nodeId)),
      upstream: Object.freeze(this.getUpstreamNodes(graphId, nodeId)),
      downstream: Object.freeze(this.getDownstreamNodes(graphId, nodeId))
    });
  }

  getUpstreamNodes(graphId, nodeId) {
    const graph = this.getGraph(graphId);
    this.#assertNodeExists(graph, nodeId);

    return this.#traverse(graph.reverseEdges, nodeId);
  }

  getDownstreamNodes(graphId, nodeId) {
    const graph = this.getGraph(graphId);
    this.#assertNodeExists(graph, nodeId);

    return this.#traverse(graph.edges, nodeId);
  }

  getTransitiveDependencies(graphId, nodeId) {
    const graph = this.getGraph(graphId);
    this.#assertNodeExists(graph, nodeId);

    return this.#traverse(graph.edges, nodeId);
  }

  propagateMetadata(graphId, nodeId, metadata = {}) {
    const graph = this.getGraph(graphId);
    this.#assertNodeExists(graph, nodeId);

    const affectedNodeIds = [nodeId, ...this.getDownstreamNodes(graphId, nodeId)];
    const nodes = new Map(graph.nodes);

    for (const affectedNodeId of affectedNodeIds) {
      const node = nodes.get(affectedNodeId);

      nodes.set(
        affectedNodeId,
        this.#freezeObject({
          ...node,
          metadata: this.#freezeObject({
            ...node.metadata,
            inherited: this.#freezeObject({
              ...(node.metadata?.inherited || {}),
              ...metadata
            })
          })
        })
      );
    }

    const nextGraph = this.#nextGraph(graph, {
      nodes,
      reason: "PROPAGATE_METADATA"
    });

    this.graphs.set(graphId, nextGraph);
    this.#emit("dependencyGraph.metadataPropagated", { graphId, nodeId, affectedNodeIds });
    this.#audit("PROPAGATE_METADATA", { graphId, nodeId, affectedNodeIds });

    return nextGraph;
  }

  validateGraph(graphOrId) {
    const graph = typeof graphOrId === "string" ? this.getGraph(graphOrId) : graphOrId;

    this.#validateGraphShape(graph);
    this.#validateNodeIntegrity(graph);
    this.#validateEdgeIntegrity(graph);
    this.#validateAcyclic(graph);

    this.#emit("dependencyGraph.validated", { graphId: graph.id });

    return true;
  }

  optimizeGraph(graphOrId) {
    const graph = typeof graphOrId === "string" ? this.getGraph(graphOrId) : graphOrId;

    const edges = this.#cloneEdgeMap(graph.edges);
    const reverseEdges = this.#cloneEdgeMap(graph.reverseEdges);

    for (const [source, targets] of edges.entries()) {
      for (const target of [...targets]) {
        if (this.#hasAlternativePath(edges, source, target)) {
          targets.delete(target);
          reverseEdges.get(target).delete(source);
        }
      }
    }

    return this.#nextGraph(graph, {
      edges,
      reverseEdges,
      reason: "OPTIMIZE_GRAPH"
    });
  }

  pruneGraph(graphId, predicate) {
    const graph = this.getGraph(graphId);

    if (typeof predicate !== "function") {
      throw new TypeError("predicate must be a function");
    }

    const nodes = new Map();
    const edges = new Map();
    const reverseEdges = new Map();

    for (const [nodeId, node] of graph.nodes.entries()) {
      if (predicate(node)) {
        nodes.set(nodeId, node);
        edges.set(nodeId, new Set());
        reverseEdges.set(nodeId, new Set());
      }
    }

    for (const [from, targets] of graph.edges.entries()) {
      if (!nodes.has(from)) continue;

      for (const to of targets) {
        if (nodes.has(to)) {
          edges.get(from).add(to);
          reverseEdges.get(to).add(from);
        }
      }
    }

    const nextGraph = this.#nextGraph(graph, {
      nodes,
      edges,
      reverseEdges,
      reason: "PRUNE_GRAPH"
    });

    this.validateGraph(nextGraph);

    this.graphs.set(graphId, nextGraph);
    this.#emit("dependencyGraph.pruned", { graphId });
    this.#audit("PRUNE_GRAPH", { graphId });

    return nextGraph;
  }

  serialize(graphId) {
    const graph = this.getGraph(graphId);

    return JSON.stringify({
      id: graph.id,
      version: graph.version,
      metadata: graph.metadata,
      context: graph.context,
      metrics: graph.metrics,
      nodes: [...graph.nodes.values()],
      edges: [...graph.edges.entries()].map(([from, targets]) => ({
        from,
        targets: [...targets]
      }))
    });
  }

  restore(serializedGraph) {
    const payload =
      typeof serializedGraph === "string"
        ? JSON.parse(serializedGraph)
        : serializedGraph;

    this.#assertString(payload.id, "payload.id");

    const nodes = new Map();
    const edges = new Map();
    const reverseEdges = new Map();

    for (const node of payload.nodes || []) {
      const normalized = this.#normalizeNode(node);
      nodes.set(normalized.id, normalized);
      edges.set(normalized.id, new Set());
      reverseEdges.set(normalized.id, new Set());
    }

    for (const edge of payload.edges || []) {
      this.#assertString(edge.from, "edge.from");

      for (const target of edge.targets || []) {
        if (!nodes.has(edge.from) || !nodes.has(target)) {
          throw new Error(`Invalid restored edge: ${edge.from} -> ${target}`);
        }

        edges.get(edge.from).add(target);
        reverseEdges.get(target).add(edge.from);
      }
    }

    const graph = this.#freezeGraph({
      id: payload.id,
      version: Number(payload.version || 1),
      nodes,
      edges,
      reverseEdges,
      metadata: this.#freezeObject(payload.metadata || {}),
      context: this.#freezeObject(payload.context || {}),
      metrics: this.#freezeObject(payload.metrics || this.#initialMetrics())
    });

    this.validateGraph(graph);

    this.graphs.set(graph.id, graph);
    this.#emit("dependencyGraph.restored", { graphId: graph.id });
    this.#audit("RESTORE_GRAPH", { graphId: graph.id });

    return graph;
  }

  getMetrics(graphId) {
    const graph = this.getGraph(graphId);

    return this.#freezeObject({
      graphId,
      version: graph.version,
      nodes: graph.nodes.size,
      dependencies: [...graph.edges.values()].reduce((sum, set) => sum + set.size, 0),
      roots: [...graph.nodes.keys()].filter((nodeId) => graph.reverseEdges.get(nodeId).size === 0),
      leaves: [...graph.nodes.keys()].filter((nodeId) => graph.edges.get(nodeId).size === 0),
      updatedAt: graph.metadata.updatedAt
    });
  }

  registerPlugin(name, plugin) {
    this.#assertString(name, "plugin name");

    if (!plugin || typeof plugin !== "object") {
      throw new TypeError("plugin must be an object");
    }

    this.plugins.set(name, Object.freeze(plugin));

    if (typeof plugin.install === "function") {
      plugin.install(this);
    }

    this.#emit("dependencyGraph.pluginRegistered", { name });

    return this;
  }

  #normalizeNode(node) {
    if (!node || typeof node !== "object") {
      throw new TypeError("node must be an object");
    }

    this.#assertString(node.id, "node.id");

    return this.#freezeObject({
      id: node.id,
      type: node.type || "generic",
      label: node.label || node.id,
      metadata: this.#freezeObject(node.metadata || {}),
      capabilities: Object.freeze([...(node.capabilities || [])]),
      createdAt: node.createdAt || this.clock().toISOString()
    });
  }

  #nextGraph(graph, patch) {
    return this.#freezeGraph({
      id: graph.id,
      version: graph.version + 1,
      nodes: patch.nodes || graph.nodes,
      edges: patch.edges || graph.edges,
      reverseEdges: patch.reverseEdges || graph.reverseEdges,
      metadata: this.#freezeObject({
        ...graph.metadata,
        updatedAt: this.clock().toISOString(),
        lastMutation: patch.reason
      }),
      context: graph.context,
      metrics: this.#freezeObject({
        ...graph.metrics,
        mutations: graph.metrics.mutations + 1,
        lastMutation: patch.reason
      })
    });
  }

  #validateGraphShape(graph) {
    if (!graph || typeof graph !== "object") {
      throw new TypeError("graph must be an object");
    }

    this.#assertString(graph.id, "graph.id");

    if (!(graph.nodes instanceof Map)) {
      throw new TypeError("graph.nodes must be a Map");
    }

    if (!(graph.edges instanceof Map)) {
      throw new TypeError("graph.edges must be a Map");
    }

    if (!(graph.reverseEdges instanceof Map)) {
      throw new TypeError("graph.reverseEdges must be a Map");
    }
  }

  #validateNodeIntegrity(graph) {
    for (const [nodeId, node] of graph.nodes.entries()) {
      if (nodeId !== node.id) {
        throw new Error(`Node integrity violation: ${nodeId}`);
      }

      if (!graph.edges.has(nodeId)) {
        throw new Error(`Missing edge bucket for node: ${nodeId}`);
      }

      if (!graph.reverseEdges.has(nodeId)) {
        throw new Error(`Missing reverse edge bucket for node: ${nodeId}`);
      }
    }
  }

  #validateEdgeIntegrity(graph) {
    for (const [from, targets] of graph.edges.entries()) {
      if (!graph.nodes.has(from)) {
        throw new Error(`Edge source does not exist: ${from}`);
      }

      for (const to of targets) {
        if (!graph.nodes.has(to)) {
          throw new Error(`Edge target does not exist: ${to}`);
        }

        if (!graph.reverseEdges.get(to).has(from)) {
          throw new Error(`Reverse edge missing: ${to} <- ${from}`);
        }
      }
    }
  }

  #validateAcyclic(graph) {
    const visiting = new Set();
    const visited = new Set();

    const visit = (nodeId) => {
      if (visiting.has(nodeId)) {
        throw new Error(`Dependency cycle detected at node: ${nodeId}`);
      }

      if (visited.has(nodeId)) return;

      visiting.add(nodeId);

      for (const target of graph.edges.get(nodeId) || []) {
        visit(target);
      }

      visiting.delete(nodeId);
      visited.add(nodeId);
    };

    for (const nodeId of graph.nodes.keys()) {
      visit(nodeId);
    }
  }

  #traverse(edgeMap, startNodeId) {
    const visited = new Set();
    const stack = [...(edgeMap.get(startNodeId) || [])];

    while (stack.length > 0) {
      const nodeId = stack.pop();

      if (visited.has(nodeId)) continue;

      visited.add(nodeId);

      for (const next of edgeMap.get(nodeId) || []) {
        stack.push(next);
      }
    }

    return [...visited];
  }

  #hasAlternativePath(edges, from, to) {
    const visited = new Set();
    const stack = [...edges.get(from)].filter((target) => target !== to);

    while (stack.length > 0) {
      const current = stack.pop();

      if (current === to) return true;
      if (visited.has(current)) continue;

      visited.add(current);

      for (const next of edges.get(current) || []) {
        stack.push(next);
      }
    }

    return false;
  }

  #cloneEdgeMap(edgeMap) {
    return new Map([...edgeMap.entries()].map(([key, value]) => [key, new Set(value)]));
  }

  #freezeGraph(graph) {
    return Object.freeze({
      ...graph,
      nodes: this.#freezeMap(graph.nodes),
      edges: this.#freezeEdgeMap(graph.edges),
      reverseEdges: this.#freezeEdgeMap(graph.reverseEdges)
    });
  }

  #freezeMap(map) {
    return Object.freeze(new Map(map));
  }

  #freezeEdgeMap(map) {
    return Object.freeze(
      new Map([...map.entries()].map(([key, value]) => [key, Object.freeze(new Set(value))]))
    );
  }

  #freezeObject(value) {
    if (!value || typeof value !== "object") return value;

    if (Array.isArray(value)) {
      return Object.freeze(value.map((item) => this.#freezeObject(item)));
    }

    return Object.freeze(
      Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, this.#freezeObject(item)])
      )
    );
  }

  #initialMetrics() {
    return this.#freezeObject({
      mutations: 0,
      validations: 0,
      emittedEvents: 0,
      createdAt: this.clock().toISOString()
    });
  }

  #assertNodeExists(graph, nodeId) {
    this.#assertString(nodeId, "nodeId");

    if (!graph.nodes.has(nodeId)) {
      throw new Error(`Dependency node not found: ${nodeId}`);
    }
  }

  #assertString(value, label) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new TypeError(`${label} must be a non-empty string`);
    }
  }

  #emit(eventName, payload) {
    if (this.eventBus && typeof this.eventBus.emit === "function") {
      this.eventBus.emit(eventName, payload);
    }

    if (this.telemetryManager && typeof this.telemetryManager.track === "function") {
      this.telemetryManager.track(eventName, payload);
    }
  }

  #audit(action, payload) {
    if (this.auditManager && typeof this.auditManager.record === "function") {
      this.auditManager.record({
        scope: "DATA_LAYER",
        component: "DataSourceDependencyGraphEngine",
        action,
        payload,
        timestamp: this.clock().toISOString()
      });
    }
  }
}

export default DataSourceDependencyGraphEngine;