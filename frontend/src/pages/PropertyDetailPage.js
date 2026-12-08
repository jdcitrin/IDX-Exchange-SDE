import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchOpenHouses, fetchPropertyDetail } from '../api/client';
import OpenHouses from '../components/OpenHouses';
import PropertyImageGallery from '../components/PropertyImageGallery';
import PropertyMap from '../components/PropertyMap';
import './PropertyDetailPage.css';

// full page for one property
export default function PropertyDetailPage() {
  const { id } = useParams();
  const [property, setProperty] = useState(null);
  const [openHouses, setOpenHouses] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    setProperty(null);
    setError(null);

    Promise.all([fetchPropertyDetail(id), fetchOpenHouses(id)])
      .then(([propertyResult, openHouseResult]) => {
        if (ignore) return;
        setProperty(propertyResult);
        setOpenHouses(openHouseResult);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  let content;
  if (error) {
    content = (
      <div className="error-message" role="alert">
        <strong>Couldn't load this property</strong>
        <p>{error}</p>
      </div>
    );
  } else if (!property) {
    content = <p className="status-message">Loading property…</p>;
  } else {
    content = (
      <div className="detail__card">
        <PropertyImageGallery rawPhotos={property.L_Photos} />

        <h2 className="detail__price">${Number(property.L_SystemPrice).toLocaleString()}</h2>
        <p className="detail__address">
          {property.L_Address}, {property.L_City}, {property.L_State} {property.L_Zip}
        </p>
        <p className="detail__stats">
          {property.L_Keyword2} beds · {Number(property.LM_Dec_3)} baths · {property.LM_Int2_3} sqft · Built{' '}
          {property.YearBuilt}
        </p>

        <section className="detail__section">
          <h3>Description</h3>
          <p>{property.L_Remarks}</p>
        </section>

        <section className="detail__section">
          <h3>Property Details</h3>
          <ul>
            <li>Listing ID: {property.L_ListingID}</li>
            <li>Property type: {property.L_Type_}</li>
            <li>Class: {property.L_Class}</li>
          </ul>
        </section>

        <section className="detail__section">
          <h3>Location</h3>
          <PropertyMap lat={property.LMD_MP_Latitude} lng={property.LMD_MP_Longitude} />
        </section>

        <section className="detail__section">
          <h3>Open Houses</h3>
          <OpenHouses openHouses={openHouses} />
        </section>
      </div>
    );
  }

  return (
    <section className="detail">
      <Link className="detail__back" to="/">‹ Back to listings</Link>
      {content}
    </section>
  );
}
