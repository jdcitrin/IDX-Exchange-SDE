import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PropertyCard from './PropertyCard';

const property = {
  listingId: '123',
  photos: '',
  price: 500000,
  address: '1 Main St',
  city: 'Irvine',
  state: 'CA',
  beds: 3,
  baths: 2,
  sqft: 1500,
};

// render the card with a fake detail page to navigate to
function renderCard() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<PropertyCard property={property} />} />
        <Route path="/property/:id" element={<p>Detail page</p>} />
      </Routes>
    </MemoryRouter>
  );
}

test('renders property data', () => {
  renderCard();
  expect(screen.getByText('$500,000')).toBeInTheDocument();
  expect(screen.getByText('1 Main St')).toBeInTheDocument();
  expect(screen.getByText('Irvine, CA')).toBeInTheDocument();
  expect(screen.getByText('3 beds')).toBeInTheDocument();
  expect(screen.getByText('2 baths')).toBeInTheDocument();
  expect(screen.getByText('1,500 sqft')).toBeInTheDocument();
});

test('clicking the card navigates to the detail page', () => {
  renderCard();
  fireEvent.click(screen.getByText('1 Main St'));
  expect(screen.getByText('Detail page')).toBeInTheDocument();
});
