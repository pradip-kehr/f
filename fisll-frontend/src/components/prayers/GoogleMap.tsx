import { GoogleMap, Marker, useLoadScript } from '@react-google-maps/api';
interface GoogleMapWithMarkerProps {
  lat: number;
  lng: number;
  zoom?: number;
}
const containerStyle = {
  width: '100%',
  height: '400px',
};
const GoogleMapWithMarker = ({ lat, lng, zoom = 14 }: GoogleMapWithMarkerProps) => {
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_API_KEY || ''
  });

  if (loadError) return <div>Error loading maps</div>;
  if (!isLoaded) return <div>Loading Maps...</div>;
  const center = { lat, lng };
  return (
    <GoogleMap mapContainerStyle={containerStyle} center={center} zoom={zoom}>
      <Marker position={center} />
    </GoogleMap>
  );
};
 
export default GoogleMapWithMarker;
