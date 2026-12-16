import { useState } from 'react';
import { parsePhotos } from '../utils/photos';
import './PropertyImageCarousel.css';

// photo slider for a listing card
export default function PropertyImageCarousel({ rawPhotos, alt }) {
  const photos = parsePhotos(rawPhotos);
  const [index, setIndex] = useState(0);

  if (photos.length === 0) {
    return <div className="property-card__photo property-card__photo--empty">No photo available</div>;
  }

  // show another photo without opening the detail page
  function show(event, newIndex) {
    event.stopPropagation();
    setIndex((newIndex + photos.length) % photos.length);
  }

  return (
    <div className="carousel">
      <img className="property-card__photo" src={photos[index]} alt={alt} />
      {photos.length > 1 && (
        <>
          <button className="carousel__arrow carousel__arrow--prev" onClick={(e) => show(e, index - 1)}>‹</button>
          <button className="carousel__arrow carousel__arrow--next" onClick={(e) => show(e, index + 1)}>›</button>
          <span className="carousel__counter">{index + 1} / {photos.length}</span>
        </>
      )}
    </div>
  );
}
