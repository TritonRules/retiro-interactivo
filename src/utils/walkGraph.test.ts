import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildWalkGraph,
  isWalkGraphData,
  nearestGraphNode,
  routeAlong,
  routeBetween,
  shortestNodePath,
  type WalkGraphData,
} from './walkGraph';

const sample: WalkGraphData = {
  source: 'test',
  license: 'ODbL-1.0',
  attribution: 'test',
  extractedAt: '2026-12-24',
  nodes: [
    [-3.688, 40.415],
    [-3.687, 40.415],
    [-3.686, 40.415],
    [-3.686, 40.416],
  ],
  edges: [
    [0, 1, 85],
    [1, 2, 85],
    [2, 3, 111],
  ],
};

describe('router peatonal OSM', () => {
  const graph = buildWalkGraph(sample);

  it('encuentra el nodo más cercano', () => {
    const nearest = nearestGraphNode(graph, [-3.6871, 40.415]);
    expect(nearest?.index).toBe(1);
  });

  it('calcula Dijkstra entre nodos conectados', () => {
    const path = shortestNodePath(graph, 0, 3);
    expect(path?.nodes).toEqual([0, 1, 2, 3]);
    expect(path?.distanceMeters).toBe(281);
  });

  it('sigue la red y no la línea recta cuando hay camino', () => {
    const routed = routeBetween(graph, [-3.688, 40.415], [-3.686, 40.416]);
    expect(routed.fallback).toBe(false);
    expect(routed.coordinates.length).toBeGreaterThan(2);
    expect(routed.distanceMeters).toBeGreaterThan(200);
  });

  it('cae a línea recta si un punto queda desconectado', () => {
    const routed = routeBetween(graph, [-3.688, 40.415], [-3.65, 40.45]);
    expect(routed.fallback).toBe(true);
    expect(routed.coordinates).toHaveLength(2);
  });

  it('encadena varios puntos y marca fallback parcial', () => {
    const routed = routeAlong(graph, [
      [-3.688, 40.415],
      [-3.686, 40.415],
      [-3.65, 40.45],
    ]);
    expect(routed.fallback).toBe(true);
    expect(routed.coordinates.length).toBeGreaterThan(3);
  });

  it('el grafo publicado del Retiro es usable', () => {
    const raw = JSON.parse(
      readFileSync(join(process.cwd(), 'src/data/walk-graph.json'), 'utf8'),
    ) as unknown;
    expect(isWalkGraphData(raw)).toBe(true);
    if (!isWalkGraphData(raw)) return;
    const park = buildWalkGraph(raw);
    expect(park.nodes.length).toBeGreaterThan(1000);
    const estanque: [number, number] = [-3.6839322, 40.4171511];
    const palacio: [number, number] = [-3.6820649, 40.4135979];
    const routed = routeBetween(park, estanque, palacio);
    expect(routed.coordinates.length).toBeGreaterThan(4);
    expect(routed.fallback).toBe(false);
  });
});
