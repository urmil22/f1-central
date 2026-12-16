import { geoMercator, geoPath } from "d3-geo";
import collection from "./f1-circuits.geo.json";

// Source: github.com/bacinger/f1-circuits, f1-circuits.geojson (MIT, public/circuits/LICENSE.txt).
// Match Jolpica circuit IDs to the dataset's IDs and venue time zones.
const venues: Record<string, { geometryId: string; timeZone: string }> = {
  albert_park: { geometryId: "au-1953", timeZone: "Australia/Melbourne" },
  shanghai: { geometryId: "cn-2004", timeZone: "Asia/Shanghai" },
  suzuka: { geometryId: "jp-1962", timeZone: "Asia/Tokyo" },
  miami: { geometryId: "us-2022", timeZone: "America/New_York" },
  villeneuve: { geometryId: "ca-1978", timeZone: "America/Toronto" },
  monaco: { geometryId: "mc-1929", timeZone: "Europe/Monaco" },
  catalunya: { geometryId: "es-1991", timeZone: "Europe/Madrid" },
  red_bull_ring: { geometryId: "at-1969", timeZone: "Europe/Vienna" },
  silverstone: { geometryId: "gb-1948", timeZone: "Europe/London" },
  spa: { geometryId: "be-1925", timeZone: "Europe/Brussels" },
  hungaroring: { geometryId: "hu-1986", timeZone: "Europe/Budapest" },
  zandvoort: { geometryId: "nl-1948", timeZone: "Europe/Amsterdam" },
  monza: { geometryId: "it-1922", timeZone: "Europe/Rome" },
  madring: { geometryId: "es-2026", timeZone: "Europe/Madrid" },
  baku: { geometryId: "az-2016", timeZone: "Asia/Baku" },
  sepang: { geometryId: "my-1999", timeZone: "Asia/Kuala_Lumpur" },
  marina_bay: { geometryId: "sg-2008", timeZone: "Asia/Singapore" },
  americas: { geometryId: "us-2012", timeZone: "America/Chicago" },
  rodriguez: { geometryId: "mx-1962", timeZone: "America/Mexico_City" },
  interlagos: { geometryId: "br-1940", timeZone: "America/Sao_Paulo" },
  vegas: { geometryId: "us-2023", timeZone: "America/Los_Angeles" },
  losail: { geometryId: "qa-2004", timeZone: "Asia/Qatar" },
  yas_marina: { geometryId: "ae-2009", timeZone: "Asia/Dubai" },
  bahrain: { geometryId: "bh-2002", timeZone: "Asia/Bahrain" },
  jeddah: { geometryId: "sa-2021", timeZone: "Asia/Riyadh" },
  imola: { geometryId: "it-1953", timeZone: "Europe/Rome" },
};

const features = new Map(
  collection.features.map((feature) => [feature.properties.id, feature]),
);

type Circuit = { path: string; lengthKm: string; timeZone: string };
const projected = new Map<string, Circuit>();

export function getCircuit(id?: string): Circuit | undefined {
  if (!id) return;
  const cached = projected.get(id);
  if (cached) return cached;
  const venue = venues[id];
  const feature = venue && features.get(venue.geometryId);
  if (feature?.geometry.type !== "LineString") return;

  const line = {
    type: "LineString" as const,
    coordinates: feature.geometry.coordinates,
  };
  const projection = geoMercator()
    .angle(id === "yas_marina" ? 67 : 0)
    .fitExtent(
      [
        [16, 12],
        [364, 175],
      ],
      line,
    );
  const path = geoPath(projection).digits(1)(line);
  if (!path) return;
  const circuit = {
    path,
    lengthKm: (feature.properties.length / 1000).toFixed(3),
    timeZone: venue.timeZone,
  };
  projected.set(id, circuit);
  return circuit;
}
