// Use empty string for relative paths (leverages Vite proxy in dev)
const API_BASE = (import.meta.env.VITE_API_BASE) || (import.meta.env.VITE_API_URL) || "";

export default API_BASE;
