// Vercel serverless entry: every /api/* request (via vercel.json rewrite) is handled by the Express app.
import app from "../../server/src/app.js";

export default app;
