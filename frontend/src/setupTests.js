import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'util';

// react router needs these but jest's browser environment doesn't provide them
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;
