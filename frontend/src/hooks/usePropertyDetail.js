import { useEffect, useState } from 'react';
import { fetchOpenHouses, fetchPropertyDetail } from '../api/client';

// load one property and its open houses by listing id
export default function usePropertyDetail(id) {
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

  return { property, openHouses, error };
}
