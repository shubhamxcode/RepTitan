import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { JWT_EXPIRES_IN, JWT_SECRET } from "../env.js";

declare global {
	// eslint-disable-next-line @typescript-eslint/no-namespace
	namespace Express {
		interface Request {
			userId?: number;
		}
	}
}

export const signToken = (userId: number) =>
	jwt.sign({ sub: String(userId) }, JWT_SECRET, {
		expiresIn: JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
	});

export function requireAuth(req: Request, res: Response, next: NextFunction) {
	const header = req.get("Authorization") || "";
	const [scheme, token] = header.split(" ");
	if (scheme !== "Bearer" || !token) {
		return res.status(401).json({ error: "Not authenticated" });
	}
	try {
		const payload = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload;
		const id = Number(payload.sub);
		if (!Number.isInteger(id)) throw new Error("bad subject");
		req.userId = id;
		next();
	} catch {
		return res.status(401).json({ error: "Invalid or expired token" });
	}
}

/** For routes with :userId — a user may only touch their own data. */
export function requireSelf(req: Request, res: Response, next: NextFunction) {
	const id = Number(req.params.userId);
	if (!Number.isInteger(id)) {
		return res.status(400).json({ error: "Invalid user id" });
	}
	if (id !== req.userId) {
		return res.status(403).json({ error: "Forbidden" });
	}
	next();
}
