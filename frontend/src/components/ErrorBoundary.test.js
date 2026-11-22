import { fireEvent, render, screen } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary';

let shouldThrow;

function Broken() {
  if (shouldThrow) throw new Error('boom');
  return <p>Working content</p>;
}

beforeEach(() => {
  shouldThrow = false;
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  console.error.mockRestore();
});

test('renders children when nothing throws', () => {
  render(<ErrorBoundary><Broken /></ErrorBoundary>);
  expect(screen.getByText('Working content')).toBeInTheDocument();
});

test('shows the recovery UI when a child throws', () => {
  shouldThrow = true;
  render(<ErrorBoundary><Broken /></ErrorBoundary>);
  expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.');
  expect(screen.queryByText('Working content')).toBeNull();
});

test('Try again renders the children again once the error is fixed', () => {
  shouldThrow = true;
  render(<ErrorBoundary><Broken /></ErrorBoundary>);
  shouldThrow = false;
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(screen.getByText('Working content')).toBeInTheDocument();
});
