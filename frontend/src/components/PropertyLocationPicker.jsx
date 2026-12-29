import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../styles/propertyMap.css";

const defaultCenter = [20.2961, 85.8245];
const propertyMarker = L.divIcon({
  className: "property-map-marker",
  html: '<span class="property-map-marker-dot"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

function MapEvents({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });

  return null;
}

function RecenterMap({ center }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center);
  }, [center, map]);

  return null;
}

export function PropertyLocationPicker({ value, onChange }) {
  const center = value ? [value.lat, value.lng] : defaultCenter;

  return (
    <div>
      <p className="property-map-hint">Click the map to pin the property location. You can drag the marker to adjust it.</p>
      <MapContainer center={center} zoom={13} className="property-map-container">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapEvents onSelect={onChange} />
        <RecenterMap center={center} />
        {value && (
          <Marker
            position={[value.lat, value.lng]}
            icon={propertyMarker}
            draggable
            eventHandlers={{
              dragend(event) {
                const position = event.target.getLatLng();
                onChange({ lat: position.lat, lng: position.lng });
              },
            }}
          />
        )}
      </MapContainer>
      <p className="property-map-coordinates">
        {value
          ? `Selected: ${value.lat.toFixed(6)}, ${value.lng.toFixed(6)}`
          : "No location selected yet."}
      </p>
    </div>
  );
}

export default function PropertyMap({ lat, lng }) {
  const position = [lat, lng];

  return (
    <MapContainer center={position} zoom={15} className="property-map-container">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={position} icon={propertyMarker} />
    </MapContainer>
  );
}
