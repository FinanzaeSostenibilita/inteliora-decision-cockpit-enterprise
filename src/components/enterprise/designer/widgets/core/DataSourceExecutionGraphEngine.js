/**
 * Inteliora® Decision Cockpit Enterprise 2.0
 * Data Layer Core
 *
 * File:
 * src/components/enterprise/data/core/DataSourceExecutionGraphEngine.js
 *
 * Enterprise execution graph engine for data pipeline modeling,
 * validation, ordering, optimization, serialization and restoration.
 */

export class DataSourceExecutionGraphEngine {
  static NODE_TYPES = Object.freeze({
    SOURCE: "source",
    TRANSFORM: "transform",
    VALIDATION: "validation",
    CONDITION: "condition",
    SPLIT: "split",
    MERGE: "merge",
    SYNCHRONIZATION: "synchronization",
    SINK: "sink",
    CUSTOM: "custom"
  });

  static NODE_STATES = Object.freeze({
    CREATED: "created",
    READY: "ready",
    WAITING: "waiting",
    RUNNING: "running",
    COMPLETED: "completed",
    FAILED: "failed",
    SKIPPED: "skipped",
    CANCELLED: "cancelled"
  });

  constructor({
    logger = console,
    eventBus = null,
    auditManager = null,
    telemetryManager = null,
    metricsManager = null,
    pluginManager = null,
    clock = () => new Date()
  } = {}) {
    this.logger = logger;
    this.eventBus = eventBus;
    this.auditManager = auditManager;
    this.telemetryManager = telemetryManager;
    this.metricsManager = metricsManager;
    this.pluginManager = pluginManager;
    this.clock = clock;
  }

  createGraph({
    graphId,
    version = "1.0.0",
    nodes = [],
    edges = [],
    metadata = {},
    context = {}
  }) {
    this.#assertNonEmptyString(graphId, "graphId");

    const immutableNodes = nodes.map((node) => this.#createNode(node));
    const immutableEdges = edges.map((edge) => this.#createEdge(edge));

    const nodeMap = new Map(immutableNodes.map((node) => [node.id, node]));

    this.#validateUniqueNodeIds(immutableNodes);
    this.#validateEdgesReferenceExistingNodes(immutableEdges, nodeMap);

    const adjacency = this.#buildAdjacencyMap(immutableNodes, immutableEdges);
    const reverseAdjacency = this.#buildReverseAdjacencyMap(immutableNodes, immutableEdges);

    const cycles = this.#detectCycles(immutableNodes, adjacency);

    if (cycles.length > 0) {
      this.#emit("data.executionGraph.validation.failed", {
        graphId,
        reason: "cycle_detected",
        cycles
      });

      throw new DataSourceExecutionGraphError(
        "Execution graph must be a DAG. Cycles detected.",
        {
          code: "GRAPH_CYCLE_DETECTED",
          graphId,
          cycles
        }
      );
    }

    const ordering = this.#topologicalSort(immutableNodes, adjacency, reverseAdjacency);
    const stages = this.#buildExecutionStages(ordering, reverseAdjacency);
    const criticalPath = this.#calculateCriticalPath(immutableNodes, adjacency, reverseAdjacency);
    const branches = this.#analyzeBranches(immutableNodes, adjacency, reverseAdjacency);

    const graph = Object.freeze({
      id: graphId,
      version,
      createdAt: this.clock().toISOString(),
      updatedAt: this.clock().toISOString(),
      nodes: Object.freeze(immutableNodes),
      edges: Object.freeze(immutableEdges),
      nodeMap: Object.freeze(Object.fromEntries(nodeMap)),
      adjacency: this.#freezeMapOfArrays(adjacency),
      reverseAdjacency: this.#freezeMapOfArrays(reverseAdjacency),
      ordering: Object.freeze(ordering),
      stages: Object.freeze(stages.map((stage) => Object.freeze(stage))),
      criticalPath: Object.freeze(criticalPath),
      branches: Object.freeze(branches),
      metadata: Object.freeze({ ...metadata }),
      context: Object.freeze({ ...context }),
      metrics: Object.freeze(this.#buildGraphMetrics(immutableNodes, immutableEdges, stages, criticalPath))
    });

    this.#audit("DATA_EXECUTION_GRAPH_CREATED", graph);
    this.#trackMetric("data.executionGraph.created", graph.metrics);
    this.#emit("data.executionGraph.created", this.#safeGraphPayload(graph));

    return graph;
  }

  validateGraph(graph) {
    this.#assertGraph(graph);

    const nodeMap = new Map(graph.nodes.map((node) => [node.id, node]));
    this.#validateUniqueNodeIds(graph.nodes);
    this.#validateEdgesReferenceExistingNodes(graph.edges, nodeMap);

    const adjacency = this.#buildAdjacencyMap(graph.nodes, graph.edges);
    const cycles = this.#detectCycles(graph.nodes, adjacency);

    const result = Object.freeze({
      valid: cycles.length === 0,
      graphId: graph.id,
      checkedAt: this.clock().toISOString(),
      errors: Object.freeze(
        cycles.length > 0
          ? [
              Object.freeze({
                code: "GRAPH_CYCLE_DETECTED",
                message: "Execution graph contains one or more cycles.",
                cycles: Object.freeze(cycles)
              })
            ]
          : []
      )
    });

    this.#emit("data.executionGraph.validated", result);
    return result;
  }

  optimizeGraph(graph) {
    this.#assertGraph(graph);

    const orderedNodes = graph.ordering.map((nodeId) =>
      graph.nodes.find((node) => node.id === nodeId)
    );

    const optimized = this.createGraph({
      graphId: graph.id,
      version: graph.version,
      nodes: orderedNodes,
      edges: graph.edges,
      metadata: {
        ...graph.metadata,
        optimized: true,
        optimizedAt: this.clock().toISOString()
      },
      context: graph.context
    });

    this.#emit("data.executionGraph.optimized", this.#safeGraphPayload(optimized));
    return optimized;
  }

  resolveDependencies(graph, nodeId) {
    this.#assertGraph(graph);
    this.#assertNonEmptyString(nodeId, "nodeId");

    if (!graph.reverseAdjacency[nodeId]) {
      throw new DataSourceExecutionGraphError("Node not found in graph.", {
        code: "GRAPH_NODE_NOT_FOUND",
        graphId: graph.id,
        nodeId
      });
    }

    return Object.freeze({
      nodeId,
      dependencies: Object.freeze([...graph.reverseAdjacency[nodeId]]),
      dependents: Object.freeze([...graph.adjacency[nodeId]])
    });
  }

  createExecutionPlan(graph) {
    this.#assertGraph(graph);

    const plan = Object.freeze({
      graphId: graph.id,
      graphVersion: graph.version,
      generatedAt: this.clock().toISOString(),
      stages: graph.stages,
      ordering: graph.ordering,
      criticalPath: graph.criticalPath,
      branches: graph.branches,
      metadata: Object.freeze({
        totalStages: graph.stages.length,
        totalNodes: graph.nodes.length,
        totalEdges: graph.edges.length,
        parallelizableStages: graph.stages.filter((stage) => stage.length > 1).length
      })
    });

    this.#emit("data.executionGraph.executionPlan.created", plan);
    return plan;
  }

  updateNodeState(graph, nodeId, nextState, extraMetadata = {}) {
    this.#assertGraph(graph);
    this.#assertNonEmptyString(nodeId, "nodeId");

    const allowedStates = Object.values(DataSourceExecutionGraphEngine.NODE_STATES);

    if (!allowedStates.includes(nextState)) {
      throw new DataSourceExecutionGraphError("Invalid node state.", {
        code: "INVALID_NODE_STATE",
        nodeId,
        nextState
      });
    }

    const nodes = graph.nodes.map((node) => {
      if (node.id !== nodeId) return node;

      return this.#createNode({
        ...node,
        state: nextState,
        metadata: {
          ...node.metadata,
          ...extraMetadata,
          stateChangedAt: this.clock().toISOString()
        }
      });
    });

    return this.createGraph({
      graphId: graph.id,
      version: graph.version,
      nodes,
      edges: graph.edges,
      metadata: graph.metadata,
      context: graph.context
    });
  }

  serializeGraph(graph) {
    this.#assertGraph(graph);

    const serialized = JSON.stringify({
      id: graph.id,
      version: graph.version,
      createdAt: graph.createdAt,
      updatedAt: graph.updatedAt,
      nodes: graph.nodes,
      edges: graph.edges,
      metadata: graph.metadata,
      context: graph.context
    });

    this.#emit("data.executionGraph.serialized", {
      graphId: graph.id,
      bytes: serialized.length
    });

    return serialized;
  }

  restoreGraph(serializedGraph) {
    if (typeof serializedGraph !== "string" || serializedGraph.trim().length === 0) {
      throw new DataSourceExecutionGraphError("Serialized graph must be a non-empty string.", {
        code: "INVALID_SERIALIZED_GRAPH"
      });
    }

    const parsed = JSON.parse(serializedGraph);

    return this.createGraph({
      graphId: parsed.id,
      version: parsed.version,
      nodes: parsed.nodes,
      edges: parsed.edges,
      metadata: {
        ...parsed.metadata,
        restoredAt: this.clock().toISOString()
      },
      context: parsed.context
    });
  }

  #createNode(node) {
    this.#assertNonEmptyString(node.id, "node.id");

    return Object.freeze({
      id: node.id,
      type: node.type || DataSourceExecutionGraphEngine.NODE_TYPES.CUSTOM,
      label: node.label || node.id,
      priority: Number.isFinite(node.priority) ? node.priority : 0,
      weight: Number.isFinite(node.weight) ? node.weight : 1,
      state: node.state || DataSourceExecutionGraphEngine.NODE_STATES.CREATED,
      condition: node.condition || null,
      plugin: node.plugin || null,
      configuration: Object.freeze({ ...(node.configuration || {}) }),
      metadata: Object.freeze({ ...(node.metadata || {}) })
    });
  }

  #createEdge(edge) {
    this.#assertNonEmptyString(edge.from, "edge.from");
    this.#assertNonEmptyString(edge.to, "edge.to");

    return Object.freeze({
      from: edge.from,
      to: edge.to,
      type: edge.type || "dependency",
      condition: edge.condition || null,
      metadata: Object.freeze({ ...(edge.metadata || {}) })
    });
  }

  #buildAdjacencyMap(nodes, edges) {
    const map = new Map(nodes.map((node) => [node.id, []]));

    for (const edge of edges) {
      map.get(edge.from).push(edge.to);
    }

    for (const [key, values] of map.entries()) {
      map.set(key, Object.freeze([...values]));
    }

    return map;
  }

  #buildReverseAdjacencyMap(nodes, edges) {
    const map = new Map(nodes.map((node) => [node.id, []]));

    for (const edge of edges) {
      map.get(edge.to).push(edge.from);
    }

    for (const [key, values] of map.entries()) {
      map.set(key, Object.freeze([...values]));
    }

    return map;
  }

  #topologicalSort(nodes, adjacency, reverseAdjacency) {
    const inDegree = new Map(nodes.map((node) => [node.id, reverseAdjacency.get(node.id).length]));
    const nodeById = new Map(nodes.map((node) => [node.id, node]));

    const queue = nodes
      .filter((node) => inDegree.get(node.id) === 0)
      .sort((a, b) => b.priority - a.priority)
      .map((node) => node.id);

    const result = [];

    while (queue.length > 0) {
      const current = queue.shift();
      result.push(current);

      const children = [...adjacency.get(current)].sort((a, b) => {
        return nodeById.get(b).priority - nodeById.get(a).priority;
      });

      for (const child of children) {
        inDegree.set(child, inDegree.get(child) - 1);

        if (inDegree.get(child) === 0) {
          queue.push(child);
          queue.sort((a, b) => nodeById.get(b).priority - nodeById.get(a).priority);
        }
      }
    }

    if (result.length !== nodes.length) {
      throw new DataSourceExecutionGraphError("Topological sorting failed.", {
        code: "TOPOLOGICAL_SORT_FAILED"
      });
    }

    return result;
  }

  #buildExecutionStages(ordering, reverseAdjacency) {
    const levelByNode = new Map();

    for (const nodeId of ordering) {
      const dependencies = reverseAdjacency.get(nodeId);

      const level =
        dependencies.length === 0
          ? 0
          : Math.max(...dependencies.map((dependency) => levelByNode.get(dependency))) + 1;

      levelByNode.set(nodeId, level);
    }

    const stages = [];

    for (const [nodeId, level] of levelByNode.entries()) {
      if (!stages[level]) stages[level] = [];
      stages[level].push(nodeId);
    }

    return stages;
  }

  #detectCycles(nodes, adjacency) {
    const visited = new Set();
    const stack = new Set();
    const cycles = [];

    const visit = (nodeId, path) => {
      if (stack.has(nodeId)) {
        const cycleStart = path.indexOf(nodeId);
        cycles.push(Object.freeze(path.slice(cycleStart).concat(nodeId)));
        return;
      }

      if (visited.has(nodeId)) return;

      visited.add(nodeId);
      stack.add(nodeId);

      for (const next of adjacency.get(nodeId)) {
        visit(next, [...path, nodeId]);
      }

      stack.delete(nodeId);
    };

    for (const node of nodes) {
      visit(node.id, []);
    }

    return cycles;
  }

  #calculateCriticalPath(nodes, adjacency, reverseAdjacency) {
    const ordering = this.#topologicalSort(nodes, adjacency, reverseAdjacency);
    const nodeById = new Map(nodes.map((node) => [node.id, node]));
    const distance = new Map();
    const previous = new Map();

    for (const nodeId of ordering) {
      const dependencies = reverseAdjacency.get(nodeId);

      if (dependencies.length === 0) {
        distance.set(nodeId, nodeById.get(nodeId).weight);
      } else {
        const bestDependency = dependencies.reduce((best, dependency) => {
          return distance.get(dependency) > distance.get(best) ? dependency : best;
        }, dependencies[0]);

        distance.set(nodeId, distance.get(bestDependency) + nodeById.get(nodeId).weight);
        previous.set(nodeId, bestDependency);
      }
    }

    const endNode = [...distance.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

    if (!endNode) return [];

    const path = [];
    let current = endNode;

    while (current) {
      path.unshift(current);
      current = previous.get(current);
    }

    return path;
  }

  #analyzeBranches(nodes, adjacency, reverseAdjacency) {
    const parallel = [];
    const sequential = [];
    const conditional = [];
    const splits = [];
    const merges = [];
    const synchronizations = [];

    for (const node of nodes) {
      const outgoing = adjacency.get(node.id);
      const incoming = reverseAdjacency.get(node.id);

      if (outgoing.length > 1) {
        splits.push(node.id);
        parallel.push(Object.freeze({ nodeId: node.id, branches: Object.freeze([...outgoing]) }));
      }

      if (incoming.length > 1) {
        merges.push(node.id);
      }

      if (node.type === DataSourceExecutionGraphEngine.NODE_TYPES.CONDITION) {
        conditional.push(node.id);
      }

      if (node.type === DataSourceExecutionGraphEngine.NODE_TYPES.SYNCHRONIZATION) {
        synchronizations.push(node.id);
      }

      if (incoming.length === 1 && outgoing.length === 1) {
        sequential.push(node.id);
      }
    }

    return Object.freeze({
      parallel: Object.freeze(parallel),
      sequential: Object.freeze(sequential),
      conditional: Object.freeze(conditional),
      splits: Object.freeze(splits),
      merges: Object.freeze(merges),
      synchronizations: Object.freeze(synchronizations)
    });
  }

  #buildGraphMetrics(nodes, edges, stages, criticalPath) {
    return {
      nodeCount: nodes.length,
      edgeCount: edges.length,
      stageCount: stages.length,
      criticalPathLength: criticalPath.length,
      maxParallelism: stages.reduce((max, stage) => Math.max(max, stage.length), 0)
    };
  }

  #validateUniqueNodeIds(nodes) {
    const ids = new Set();

    for (const node of nodes) {
      if (ids.has(node.id)) {
        throw new DataSourceExecutionGraphError("Duplicate node id detected.", {
          code: "DUPLICATE_NODE_ID",
          nodeId: node.id
        });
      }

      ids.add(node.id);
    }
  }

  #validateEdgesReferenceExistingNodes(edges, nodeMap) {
    for (const edge of edges) {
      if (!nodeMap.has(edge.from) || !nodeMap.has(edge.to)) {
        throw new DataSourceExecutionGraphError("Edge references unknown node.", {
          code: "INVALID_GRAPH_EDGE",
          edge
        });
      }
    }
  }

  #freezeMapOfArrays(map) {
    return Object.freeze(
      Object.fromEntries(
        [...map.entries()].map(([key, value]) => [key, Object.freeze([...value])])
      )
    );
  }

  #assertGraph(graph) {
    if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
      throw new DataSourceExecutionGraphError("Invalid execution graph.", {
        code: "INVALID_EXECUTION_GRAPH"
      });
    }
  }

  #assertNonEmptyString(value, fieldName) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new DataSourceExecutionGraphError(`${fieldName} must be a non-empty string.`, {
        code: "INVALID_STRING_FIELD",
        fieldName
      });
    }
  }

  #safeGraphPayload(graph) {
    return {
      graphId: graph.id,
      version: graph.version,
      nodeCount: graph.nodes.length,
      edgeCount: graph.edges.length,
      stageCount: graph.stages.length,
      metrics: graph.metrics
    };
  }

  #emit(eventName, payload) {
    if (this.eventBus?.emit) {
      this.eventBus.emit(eventName, payload);
    }
  }

  #audit(action, graph) {
    if (this.auditManager?.record) {
      this.auditManager.record({
        action,
        entity: "DataSourceExecutionGraph",
        entityId: graph.id,
        timestamp: this.clock().toISOString(),
        metadata: this.#safeGraphPayload(graph)
      });
    }
  }

  #trackMetric(metricName, payload) {
    if (this.metricsManager?.track) {
      this.metricsManager.track(metricName, payload);
    }

    if (this.telemetryManager?.capture) {
      this.telemetryManager.capture(metricName, payload);
    }
  }
}

export class DataSourceExecutionGraphError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = "DataSourceExecutionGraphError";
    this.details = Object.freeze({ ...details });
  }
}

export default DataSourceExecutionGraphEngine;