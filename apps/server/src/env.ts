import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Must be imported FIRST (before any module that reads process.env at import time).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env"), quiet: true });

const isProduction = process.env.NODE_ENV === "production";

if (!process.env.JWT_SECRET) {
	if (isProduction) {
		throw new Error("JWT_SECRET must be set in production");
	}
	console.warn("[auth] JWT_SECRET not set — using an insecure dev secret");
}

export const JWT_SECRET = process.env.JWT_SECRET || "dev-only-insecure-secret";
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";
export { isProduction };
