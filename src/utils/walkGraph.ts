/**
 * Encaminamiento peatonal local sobre la red OSM del Retiro.
 * El grafo se genera en el repo (`src/data/walk-graph.json`); no hay API de pago.
 */
import { haversineMeters } from './geo';

export type LngLat = [number, number];

export interface WalkGraphData {
  source: string;
  license: string;
  attribution: string;
  extractedAt: string;
  nodes: LngLat[];
  edges: [number, number, number][];
}

export interface WalkGraph {
  nodes: LngLat[];
  adjacency: { to: number; weight: number }[][];
}

export interface WalkPath {
  coordinates: LngLat[];
  distanceMeters: number;
  fallback: boolean;
}

const SNAP_MAX_METERS = 140;

export function buildWalkGraph(data: WalkGraphData): WalkGraph {
  const adjacency: { to: number; weight: number }[][] = data.nodes.map(() => []);
  for (const [a, b, weight] of data.edges) {
    if (!adjacency[a] || !adjacency[b]) continue;
    adjacency[a].push({ to: b, weight });
    adjacency[b].push({ to: a, weight });
  }
  return { nodes: data.nodes, adjacency };
}

export function nearestGraphNode(
  graph: WalkGraph,
  point: LngLat,
): { index: number; distance: number } | null {
  let best = -1;
  let bestDistance = Infinity;
  for (let i = 0; i < graph.nodes.length; i += 1) {
    const distance = haversineMeters(point, graph.nodes[i]);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  if (best < 0) return null;
  return { index: best, distance: bestDistance };
}

class MinHeap {
  private readonly items: { index: number; cost: number }[] = [];

  get size() {
    return this.items.length;
  }

  push(index: number, cost: number) {
    this.items.push({ index, cost });
    this.bubbleUp(this.items.length - 1);
  }

  pop(): { index: number; cost: number } | undefined {
    if (this.items.length === 0) return undefined;
    const top = this.items[0];
    const last = this.items.pop()!;
    if (this.items.length > 0) {
      this.items[0] = last;
      this.sinkDown(0);
    }
    return top;
  }

  private bubbleUp(i: number) {
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.items[parent].cost <= this.items[i].cost) break;
      [this.items[parent], this.items[i]] = [this.items[i], this.items[parent]];
      i = parent;
    }
  }

  private sinkDown(i: number) {
    const n = this.items.length;
    while (true) {
      let smallest = i;
      const left = i * 2 + 1;
      const right = left + 1;
      if (left < n && this.items[left].cost < this.items[smallest].cost) smallest = left;
      if (right < n && this.items[right].cost < this.items[smallest].cost) smallest = right;
      if (smallest === i) break;
      [this.items[smallest], this.items[i]] = [this.items[i], this.items[smallest]];
      i = smallest;
    }
  }
}

/** Camino más corto (Dijkstra) entre dos nodos del grafo. */
export function shortestNodePath(
  graph: WalkGraph,
  from: number,
  to: number,
): { nodes: number[]; distanceMeters: number } | null {
  if (from === to) return { nodes: [from], distanceMeters: 0 };
  const dist = new Array<number>(graph.nodes.length).fill(Infinity);
  const prev = new Array<number>(graph.nodes.length).fill(-1);
  const heap = new MinHeap();
  dist[from] = 0;
  heap.push(from, 0);

  while (heap.size > 0) {
    const current = heap.pop()!;
    if (current.cost !== dist[current.index]) continue;
    if (current.index === to) break;
    for (const edge of graph.adjacency[current.index]) {
      const next = current.cost + edge.weight;
      if (next < dist[edge.to]) {
        dist[edge.to] = next;
        prev[edge.to] = current.index;
        heap.push(edge.to, next);
      }
    }
  }

  if (!Number.isFinite(dist[to])) return null;
  const nodes = [to];
  while (nodes[0] !== from) {
    const step = prev[nodes[0]];
    if (step < 0) return null;
    nodes.unshift(step);
  }
  return { nodes, distanceMeters: dist[to] };
}

function straightPath(from: LngLat, to: LngLat): WalkPath {
  return {
    coordinates: [from, to],
    distanceMeters: haversineMeters(from, to),
    fallback: true,
  };
}

/** Une dos puntos por la red peatonal; si no hay camino, línea recta. */
export function routeBetween(graph: WalkGraph | null, from: LngLat, to: LngLat): WalkPath {
  if (!graph || graph.nodes.length === 0) return straightPath(from, to);
  const start = nearestGraphNode(graph, from);
  const end = nearestGraphNode(graph, to);
  if (!start || !end || start.distance > SNAP_MAX_METERS || end.distance > SNAP_MAX_METERS) {
    return straightPath(from, to);
  }
  const path = shortestNodePath(graph, start.index, end.index);
  if (!path) return straightPath(from, to);

  const coordinates: LngLat[] = [from];
  for (const index of path.nodes) {
    const node = graph.nodes[index];
    const last = coordinates[coordinates.length - 1];
    if (last[0] !== node[0] || last[1] !== node[1]) coordinates.push(node);
  }
  const last = coordinates[coordinates.length - 1];
  if (last[0] !== to[0] || last[1] !== to[1]) coordinates.push(to);

  let distance = start.distance + path.distanceMeters + end.distance;
  if (coordinates.length < 2) return straightPath(from, to);
  return { coordinates, distanceMeters: distance, fallback: false };
}

/** Encadena varios puntos; cada tramo desconectado cae a línea recta. */
export function routeAlong(graph: WalkGraph | null, points: LngLat[]): WalkPath {
  if (points.length === 0) {
    return { coordinates: [], distanceMeters: 0, fallback: true };
  }
  if (points.length === 1) {
    return { coordinates: [points[0]], distanceMeters: 0, fallback: false };
  }
  const coordinates: LngLat[] = [];
  let distanceMeters = 0;
  let fallback = false;
  for (let i = 0; i < points.length - 1; i += 1) {
    const segment = routeBetween(graph, points[i], points[i + 1]);
    distanceMeters += segment.distanceMeters;
    fallback = fallback || segment.fallback;
    const slice = i === 0 ? segment.coordinates : segment.coordinates.slice(1);
    coordinates.push(...slice);
  }
  return { coordinates, distanceMeters, fallback };
}

export function isWalkGraphData(value: unknown): value is WalkGraphData {
  if (!value || typeof value !== 'object') return false;
  const data = value as WalkGraphData;
  return Array.isArray(data.nodes) && Array.isArray(data.edges) && data.nodes.length > 0;
}
