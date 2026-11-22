// convert 24 hour time to 12 hour am pm time
function formatTime(time) {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

// pull OpenHouseRemarks out of the all_data json
function getRemarks(allData) {
  try {
    return JSON.parse(allData).OpenHouseRemarks || null;
  } catch {
    return null;
  }
}

// list open houses or say none are scheduled
export default function OpenHouses({ openHouses }) {
  if (openHouses.length === 0) return <p>No open houses scheduled</p>;

  return (
    <ul>
      {openHouses.map((openHouse) => {
        const remarks = getRemarks(openHouse.allData);
        return (
          <li key={openHouse.id}>
            {openHouse.date}, {formatTime(openHouse.startTime)} - {formatTime(openHouse.endTime)}
            {remarks && <p>{remarks}</p>}
          </li>
        );
      })}
    </ul>
  );
}
