import servicesData from '../data/services.json';
import osmData from '../data/services-osm.json';
import infoData from '../data/services-info.json';
import type { ParkService } from '../types/service';
import {
  osmServicesDatasetSchema,
  type OsmServicesDataset,
} from './osmServices.shared.mjs';
import { validateServices } from './validateServices';
import { serviceInfoDatasetSchema, type ServiceInfo } from './serviceInfo.shared.mjs';
import { applyServiceInfo, mergeServices } from './servicesMerge';

export {
  applyServiceInfo,
  mergeServices,
  osmServiceDescription,
  osmToParkService,
} from './servicesMerge';

const result = validateServices(servicesData);

if (!result.ok) {
  throw new Error(
    `Datos de servicios inválidos:\n${result.errors.map((e) => `- ${e}`).join('\n')}`,
  );
}

const osmParsed = osmServicesDatasetSchema.safeParse(osmData);
if (!osmParsed.success) {
  throw new Error(
    `services-osm.json inválido:\n${osmParsed.error.issues
      .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')}`,
  );
}

/** Metadatos de la extracción OSM (atribución, fecha, contorno del parque). */
export const osmServicesDataset: OsmServicesDataset = osmParsed.data;

const infoParsed = serviceInfoDatasetSchema.safeParse(infoData);
if (!infoParsed.success) {
  throw new Error(
    `services-info.json inválido:\n${infoParsed.error.issues
      .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')}`,
  );
}

/** Información verificada de los locales (teléfono, horario, precios, estado). */
export const serviceInfoList: ServiceInfo[] = infoParsed.data.services;

/** Servicios curados (services.json) + servicios OSM nuevos (services-osm.json). */
export const services: ParkService[] = applyServiceInfo(
  mergeServices(result.services, osmServicesDataset.services, osmServicesDataset.matches),
  serviceInfoList,
);

export function servicesToGeoJSON(list: ParkService[] = services) {
  return {
    type: 'FeatureCollection' as const,
    features: list.map((service) => ({
      type: 'Feature' as const,
      geometry: {
        type: 'Point' as const,
        coordinates: service.coordinates,
      },
      properties: {
        id: service.id,
        name: service.name,
        type: service.type,
        status: service.status,
        kind: 'service' as const,
      },
    })),
  };
}
