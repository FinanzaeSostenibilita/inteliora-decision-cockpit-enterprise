// src/components/enterprise/scoring/core/ScoringEngineLineageEngine.js

export default class ScoringEngineLineageEngine {
  constructor({
    logger = console,
    telemetry = null,
    audit = null,
    governance = null,
    compliance = null,
    monitoring = null,
    clock = () => new Date(),
    idGenerator = () =>
      `lineage_${Date.now()}_${Math.random().toString(36).slice(2)}`
  } = {}) {
    this.logger = logger;
    this.telemetry = telemetry;
    this.audit = audit;
    this.governance = governance;
    this.compliance = compliance;
    this.monitoring = monitoring;
    this.clock = clock;
    this.idGenerator = idGenerator;

    this.lineageRegistry = new Map();
    this.nodeIndex = new Map();
    this.edgeIndex = new Map();
    this.executionIndex = new Map();
    this.pipelineIndex = new Map();
    this.scoreIndex = new Map();
    this.versionIndex = new Map();
    this.snapshotIndex = new Map();
    this.checkpointIndex = new Map();
    this.timeline = [];

    this.extensions = new Map();

    Object.seal(this);
  }

  createLineage({
    type,
    scoreId = null,
    executionId = null,
    pipelineId = null,
    orchestrationId = null,
    source = null,
    destination = null,
    metadata = {},
    version = "1.0.0"
  }) {
    this.#assertString(type, "type");

    const id = this.idGenerator();
    const now = this.#now();

    const lineage = {
      id,
      type,
      version,
      status: "active",
      scoreId,
      executionId,
      pipelineId,
      orchestrationId,
      source,
      destination,
      nodes: new Map(),
      edges: new Map(),
      metadata: this.#clone(metadata),
      history: [],
      createdAt: now,
      updatedAt: now
    };

    this.lineageRegistry.set(id, lineage);
    this.#indexLineage(lineage);
    this.#record(lineage, "created", { type, source, destination });

    return this.#serializeLineage(lineage);
  }

  addNode(lineageId, node) {
    const lineage = this.#getLineage(lineageId);
    const nodeId = node.id || this.idGenerator();

    const normalized = {
      id: nodeId,
      kind: node.kind || "generic",
      label: node.label || nodeId,
      role: node.role || "intermediate",
      origin: node.origin || null,
      destination: node.destination || null,
      metadata: this.#clone(node.metadata || {}),
      createdAt: this.#now()
    };

    lineage.nodes.set(nodeId, normalized);
    this.nodeIndex.set(nodeId, lineageId);
    this.#touch(lineage);
    this.#record(lineage, "node_added", normalized);

    return this.#clone(normalized);
  }

  addEdge(lineageId, edge) {
    const lineage = this.#getLineage(lineageId);

    this.#assertString(edge.from, "edge.from");
    this.#assertString(edge.to, "edge.to");

    if (!lineage.nodes.has(edge.from) || !lineage.nodes.has(edge.to)) {
      throw new Error("Lineage edge references unknown nodes");
    }

    const edgeId = edge.id || this.idGenerator();

    const normalized = {
      id: edgeId,
      from: edge.from,
      to: edge.to,
      kind: edge.kind || "dependency",
      transformation: edge.transformation || null,
      calculation: edge.calculation || null,
      normalization: edge.normalization || null,
      aggregation: edge.aggregation || null,
      enrichment: edge.enrichment || null,
      metadata: this.#clone(edge.metadata || {}),
      createdAt: this.#now()
    };

    lineage.edges.set(edgeId, normalized);
    this.edgeIndex.set(edgeId, lineageId);
    this.#assertAcyclic(lineage);
    this.#touch(lineage);
    this.#record(lineage, "edge_added", normalized);

    return this.#clone(normalized);
  }

  propagateMetadata(lineageId, fromNodeId, metadata = {}) {
    const lineage = this.#getLineage(lineageId);
    const visited = this.traverse(lineageId, fromNodeId, "downstream");

    for (const node of visited) {
      const target = lineage.nodes.get(node.id);
      target.metadata = {
        ...target.metadata,
        propagated: {
          ...(target.metadata.propagated || {}),
          ...this.#clone(metadata)
        }
      };
    }

    this.#touch(lineage);
    this.#record(lineage, "metadata_propagated", { fromNodeId, metadata });

    return visited.length;
  }

  traverse(lineageId, nodeId, direction = "downstream") {
    const lineage = this.#getLineage(lineageId);

    if (!lineage.nodes.has(nodeId)) {
      throw new Error(`Unknown lineage node: ${nodeId}`);
    }

    const result = [];
    const visited = new Set();
    const stack = [nodeId];

    while (stack.length) {
      const current = stack.pop();

      if (visited.has(current)) continue;
      visited.add(current);

      const node = lineage.nodes.get(current);
      result.push(this.#clone(node));

      for (const edge of lineage.edges.values()) {
        if (direction === "downstream" && edge.from === current) {
          stack.push(edge.to);
        }

        if (direction === "upstream" && edge.to === current) {
          stack.push(edge.from);
        }
      }
    }

    return result;
  }

  analyzeImpact(lineageId, nodeId) {
    const downstream = this.traverse(lineageId, nodeId, "downstream");
    const upstream = this.traverse(lineageId, nodeId, "upstream");

    return {
      lineageId,
      nodeId,
      affectedNodes: downstream.filter((node) => node.id !== nodeId),
      upstreamDependencies: upstream.filter((node) => node.id !== nodeId),
      affectedCount: Math.max(downstream.length - 1, 0),
      dependencyCount: Math.max(upstream.length - 1, 0),
      analyzedAt: this.#now()
    };
  }

  createSnapshot(lineageId, label = "snapshot") {
    const lineage = this.#getLineage(lineageId);

    const snapshot = {
      id: this.idGenerator(),
      lineageId,
      label,
      version: lineage.version,
      payload: this.#serializeLineage(lineage),
      createdAt: this.#now()
    };

    this.snapshotIndex.set(snapshot.id, snapshot);
    this.#record(lineage, "snapshot_created", {
      snapshotId: snapshot.id,
      label
    });

    return this.#clone(snapshot);
  }

  createCheckpoint(lineageId, label = "checkpoint") {
    const lineage = this.#getLineage(lineageId);

    const checkpoint = {
      id: this.idGenerator(),
      lineageId,
      label,
      stateHash: this.#hash(this.#serializeLineage(lineage)),
      createdAt: this.#now()
    };

    this.checkpointIndex.set(checkpoint.id, checkpoint);
    this.#record(lineage, "checkpoint_created", checkpoint);

    return this.#clone(checkpoint);
  }

  reconstruct(lineageId) {
    const lineage = this.#getLineage(lineageId);

    return {
      lineage: this.#serializeLineage(lineage),
      history: this.#clone(lineage.history),
      timeline: this.timeline.filter((item) => item.lineageId === lineageId)
    };
  }

  search(predicate) {
    if (typeof predicate !== "function") {
      throw new Error("search predicate must be a function");
    }

    return [...this.lineageRegistry.values()]
      .filter((lineage) => predicate(this.#serializeLineage(lineage)))
      .map((lineage) => this.#serializeLineage(lineage));
  }

  query(criteria = {}) {
    return this.search((lineage) => {
      return Object.entries(criteria).every(([key, value]) => {
        return lineage[key] === value || lineage.metadata?.[key] === value;
      });
    });
  }

  getLineage(lineageId) {
    return this.#serializeLineage(this.#getLineage(lineageId));
  }

  getGraph(lineageId) {
    const lineage = this.#getLineage(lineageId);

    return {
      lineageId,
      nodes: [...lineage.nodes.values()].map((node) => this.#clone(node)),
      edges: [...lineage.edges.values()].map((edge) => this.#clone(edge))
    };
  }

  versionLineage(lineageId, version) {
    this.#assertString(version, "version");

    const lineage = this.#getLineage(lineageId);
    lineage.version = version;

    if (!this.versionIndex.has(version)) {
      this.versionIndex.set(version, new Set());
    }

    this.versionIndex.get(version).add(lineageId);
    this.#touch(lineage);
    this.#record(lineage, "version_changed", { version });

    return this.#serializeLineage(lineage);
  }

  runDiagnostics(lineageId) {
    const lineage = this.#getLineage(lineageId);

    const orphanNodes = [...lineage.nodes.keys()].filter((nodeId) => {
      return ![...lineage.edges.values()].some(
        (edge) => edge.from === nodeId || edge.to === nodeId
      );
    });

    const health = {
      lineageId,
      nodeCount: lineage.nodes.size,
      edgeCount: lineage.edges.size,
      orphanNodes,
      isAcyclic: this.#isAcyclic(lineage),
      status: orphanNodes.length ? "warning" : "healthy",
      checkedAt: this.#now()
    };

    this.monitoring?.record?.("scoring.lineage.health", health);
    return health;
  }

  registerExtension(name, extension) {
    this.#assertString(name, "extension name");

    if (!extension || typeof extension !== "object") {
      throw new Error("extension must be an object");
    }

    this.extensions.set(name, Object.freeze({ ...extension }));

    return {
      name,
      registered: true,
      registeredAt: this.#now()
    };
  }

  emitGovernanceEvent(lineageId, eventType, payload = {}) {
    const lineage = this.#getLineage(lineageId);

    const event = {
      lineageId,
      eventType,
      payload: this.#clone(payload),
      emittedAt: this.#now()
    };

    this.governance?.handleLineageEvent?.(event);
    this.compliance?.handleLineageEvent?.(event);
    this.audit?.record?.(event);

    this.#record(lineage, "governance_event_emitted", event);

    return event;
  }

  serialize(lineageId) {
    return JSON.stringify(this.getLineage(lineageId));
  }

  deserialize(serialized) {
    const parsed = JSON.parse(serialized);

    const lineage = {
      ...parsed,
      nodes: new Map(parsed.nodes.map((node) => [node.id, node])),
      edges: new Map(parsed.edges.map((edge) => [edge.id, edge]))
    };

    this.lineageRegistry.set(lineage.id, lineage);
    this.#indexLineage(lineage);

    return this.#serializeLineage(lineage);
  }

  #getLineage(lineageId) {
    const lineage = this.lineageRegistry.get(lineageId);

    if (!lineage) {
      throw new Error(`Unknown scoring lineage: ${lineageId}`);
    }

    return lineage;
  }

  #indexLineage(lineage) {
    if (lineage.executionId) this.executionIndex.set(lineage.executionId, lineage.id);
    if (lineage.pipelineId) this.pipelineIndex.set(lineage.pipelineId, lineage.id);
    if (lineage.scoreId) this.scoreIndex.set(lineage.scoreId, lineage.id);

    if (!this.versionIndex.has(lineage.version)) {
      this.versionIndex.set(lineage.version, new Set());
    }

    this.versionIndex.get(lineage.version).add(lineage.id);
  }

  #touch(lineage) {
    lineage.updatedAt = this.#now();
  }

  #record(lineage, action, payload = {}) {
    const entry = {
      id: this.idGenerator(),
      lineageId: lineage.id,
      action,
      payload: this.#clone(payload),
      timestamp: this.#now()
    };

    lineage.history.push(entry);
    this.timeline.push(entry);

    this.telemetry?.record?.("scoring.lineage.event", entry);
    this.audit?.record?.(entry);
  }

  #assertAcyclic(lineage) {
    if (!this.#isAcyclic(lineage)) {
      throw new Error("Lineage graph must remain a DAG");
    }
  }

  #isAcyclic(lineage) {
    const visiting = new Set();
    const visited = new Set();

    const visit = (nodeId) => {
      if (visiting.has(nodeId)) return false;
      if (visited.has(nodeId)) return true;

      visiting.add(nodeId);

      for (const edge of lineage.edges.values()) {
        if (edge.from === nodeId && !visit(edge.to)) {
          return false;
        }
      }

      visiting.delete(nodeId);
      visited.add(nodeId);
      return true;
    };

    for (const nodeId of lineage.nodes.keys()) {
      if (!visit(nodeId)) return false;
    }

    return true;
  }

  #serializeLineage(lineage) {
    return {
      ...lineage,
      nodes: [...lineage.nodes.values()].map((node) => this.#clone(node)),
      edges: [...lineage.edges.values()].map((edge) => this.#clone(edge)),
      metadata: this.#clone(lineage.metadata),
      history: this.#clone(lineage.history)
    };
  }

  #assertString(value, name) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new Error(`${name} must be a non-empty string`);
    }
  }

  #clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  #now() {
    return this.clock().toISOString();
  }

  #hash(value) {
    const serialized = JSON.stringify(value);
    let hash = 0;

    for (let i = 0; i < serialized.length; i += 1) {
      hash = (hash << 5) - hash + serialized.charCodeAt(i);
      hash |= 0;
    }

    return `h_${Math.abs(hash)}`;
  }
}