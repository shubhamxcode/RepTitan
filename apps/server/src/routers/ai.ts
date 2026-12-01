import { Router, type Router as ExpressRouter } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";

const router: ExpressRouter = Router();
router.use(requireAuth);

const chatSchema = z.object({ prompt: z.string().trim().min(1).max(12000) });

// Proxy to Gemini so the API key stays on the server.
router.post("/chat", async (req, res) => {
	const apiKey = process.env.GEMINI_API_KEY;
	if (!apiKey) {
		return res.status(503).json({ error: "AI chat is not configured" });
	}
	const parsed = chatSchema.safeParse(req.body);
	if (!parsed.success) {
		return res.status(400).json({ error: "A prompt is required" });
	}
	const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
	try {
		const upstream = await fetch(
			`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
			{
				method: "POST",
				headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
				body: JSON.stringify({
					contents: [{ parts: [{ text: parsed.data.prompt }] }],
					generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
				}),
				signal: AbortSignal.timeout(30_000),
			},
		);
		if (!upstream.ok) {
			console.error("Gemini error:", upstream.status, await upstream.text());
			return res.status(502).json({ error: "AI service error" });
		}
		const data = (await upstream.json()) as any;
		const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
		res.json({ text: text || "" });
	} catch (error) {
		console.error("AI chat error:", error);
		res.status(502).json({ error: "AI service unavailable" });
	}
});

export default router;
