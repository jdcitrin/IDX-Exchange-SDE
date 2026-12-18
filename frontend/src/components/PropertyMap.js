// google map and directions link for a location
export default function PropertyMap({ lat, lng }) {
  // some listings have 0 instead of a real location which would put the map in the ocean
  if (!Number(lat) || !Number(lng)) return <p>Location not available</p>;

  const key = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;

  return (
    <div className="property-map">
      <iframe
        title="Property location"
        width="100%"
        height="350"
        src={`https://www.google.com/maps/embed/v1/place?key=${key}&q=${lat},${lng}&zoom=15`}
      />
      <a href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`} target="_blank" rel="noreferrer">
        Get Directions
      </a>
    </div>
  );
}
