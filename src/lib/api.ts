import ky from "ky";

// Set up a base ky instance
export const api = ky.create({
	prefixUrl: import.meta.env.VITE_API_URL,
	credentials: "include",
});
