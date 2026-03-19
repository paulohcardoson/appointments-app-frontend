import ky from 'ky';

// Set up a base ky instance
export const api = ky.create({
  prefixUrl: 'http://localhost:8080',
  credentials: 'include',
});
