import { MapContainer, TileLayer, Polyline, Marker, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { DivIcon } from 'leaflet';

type Point = { lat: number; lon: number; at?: string };

const markerIcon = new DivIcon({
  className: 'iss-marker',
  html: '🛰️',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

export function IssMap({ points }: { points: Point[] }) {
  if (!points?.length) return null;
  const last = points[points.length - 1];
  const path = points.map((p) => [p.lat, p.lon]) as [number, number][];
  const center: [number, number] = [last.lat, last.lon];

  return (
    <MapContainer center={center} zoom={3} style={{ height: 300, width: '100%', borderRadius: 12 }} scrollWheelZoom={false}>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Polyline positions={path} pathOptions={{ color: '#8c6bff', weight: 3 }} />
      <Marker position={center} icon={markerIcon}>
        <Tooltip>ISS current</Tooltip>
      </Marker>
    </MapContainer>
  );
}

