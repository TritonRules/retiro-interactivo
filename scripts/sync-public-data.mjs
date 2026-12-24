#!/usr/bin/env node
/**
 * Genera `public/data/` desde la fuente única `src/data/`.
 * El informe interno de agenda no se publica.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'src/data');
const publicDir = join(root, 'public/data');
const e2e = process.env.E2E_FIXTURE === '1';

mkdirSync(publicDir, { recursive: true });

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function writeJson(path, data) {
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
}

function placesToGeoJSON(list) {
  return {
    type: 'FeatureCollection',
    features: list.map((place) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: place.coordinates },
      properties: {
        id: place.id,
        slug: place.slug,
        name: place.name,
        category: place.category,
        status: place.status,
      },
    })),
  };
}

function routesToGeoJSON(list) {
  return {
    type: 'FeatureCollection',
    features: list.map((route) => ({
      type: 'Feature',
      properties: { id: route.id, slug: route.slug, name: route.name },
      geometry: route.geometry,
    })),
  };
}

function eventsToGeoJSON(events) {
  return {
    type: 'FeatureCollection',
    features: events
      .filter((event) => Array.isArray(event.coordinates))
      .map((event) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: event.coordinates },
        properties: {
          id: event.id,
          slug: event.slug,
          title: event.title,
          startAt: event.startAt,
          status: event.status,
          venue: event.venue,
        },
      })),
  };
}

function withFixtureVideos(list, fixtures) {
  if (!e2e || !fixtures) return list;
  return list.map((item) => (fixtures[item.id] ? { ...item, videos: fixtures[item.id] } : item));
}

const videoFixtures = e2e ? readJson(join(root, 'e2e/fixtures/videos.json')) : null;
const places = withFixtureVideos(readJson(join(srcDir, 'places.json')), videoFixtures?.places);
const routes = withFixtureVideos(readJson(join(srcDir, 'routes.json')), videoFixtures?.routes);
const events = e2e ? readJson(join(root, 'e2e/fixtures/events.json')) : readJson(join(srcDir, 'events.json'));
const services = readJson(join(srcDir, 'services.json'));

writeJson(join(publicDir, 'places.json'), places);
writeJson(join(publicDir, 'places.geojson'), placesToGeoJSON(places));
writeJson(join(publicDir, 'routes.json'), routes);
writeJson(join(publicDir, 'routes.geojson'), routesToGeoJSON(routes));
writeJson(join(publicDir, 'events.json'), events);
writeJson(join(publicDir, 'events.geojson'), eventsToGeoJSON(events));
copyFileSync(join(srcDir, 'services.json'), join(publicDir, 'services.json'));
copyFileSync(join(srcDir, 'services-osm.json'), join(publicDir, 'services-osm.json'));
copyFileSync(join(srcDir, 'services-info.json'), join(publicDir, 'services-info.json'));
copyFileSync(join(srcDir, 'walk-graph.json'), join(publicDir, 'walk-graph.json'));

const publicationSrc = join(srcDir, 'events-publication.json');
if (existsSync(publicationSrc) && !e2e) {
  copyFileSync(publicationSrc, join(publicDir, 'events-publication.json'));
}

const servicesGeo = {
  type: 'FeatureCollection',
  features: services.map((service) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: service.coordinates },
    properties: {
      id: service.id,
      name: service.name,
      type: service.type,
      status: service.status,
      kind: 'service',
    },
  })),
};
writeJson(join(publicDir, 'services.geojson'), servicesGeo);

const reportPublic = join(publicDir, 'event-build-report.json');
if (existsSync(reportPublic)) rmSync(reportPublic);

console.log('public/data sincronizado desde src/data');
