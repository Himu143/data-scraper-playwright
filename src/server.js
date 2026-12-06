import "dotenv/config";
import { timingSafeEqual } from "node:crypto";
import express from "express";
import { scrapeSite } from "./scraper.js";

const apiKey = process.env.SCRAPER_API_KEY;
const allowedHosts = new Set(
  (process.env.SCRAPER_ALLOWED_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean),
);

if (!apiKey) {
  throw new Error("Set SCRAPER_API_KEY before starting the scraper API.");
}
if (allowedHosts.size === 0) {
  throw new Error(
    "Set SCRAPER_ALLOWED_HOSTS to one or more allowed hostnames.",
  );
}
const maxPages = Number(process.env.MAX_PAGES ?? 25);
if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 100) {
  throw new Error("MAX_PAGES must be an integer between 1 and 100.");
}

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "16kb" }));

// Health check endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Playwright Scraper API is running",
    endpoints: {
      health: "GET /",
      scrape: "POST /scrape",
    },
  });
});

app.post("/scrape", async (req, res) => {
  const authorization = req.get("authorization") ?? "";
  const providedKey = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";
  const providedBuffer = Buffer.from(providedKey);
  const expectedBuffer = Buffer.from(apiKey);

  if (
    providedBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(providedBuffer, expectedBuffer)
  ) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (typeof req.body?.url !== "string") {
    return res.status(400).json({ error: "Body must contain a url string." });
  }

  let url;
  try {
    url = new URL(req.body.url);
  } catch {
    return res.status(400).json({ error: "Provide a valid URL." });
  }

  if (!["http:", "https:"].includes(url.protocol)) {
    return res.status(400).json({ error: "URL must use http or https." });
  }
  if (url.username || url.password) {
    return res
      .status(400)
      .json({ error: "URLs with embedded credentials are not allowed." });
  }
  if (!allowedHosts.has(url.hostname.toLowerCase())) {
    return res.status(403).json({ error: "This hostname is not allowed." });
  }

  try {
    const result = await scrapeSite(url.href, maxPages);
    return res.json(result);
  } catch (error) {
    console.error("Scrape failed:", error);
    return res
      .status(502)
      .json({ error: "Scrape failed. Check the service logs." });
  }
});

const port = Number(process.env.PORT ?? 3000);
const server = app.listen(port, "0.0.0.0", () => {
  console.log(`Scraper API listening on port ${port}`);
});

server.on("error", (error) => {
  console.error("Could not start scraper API:", error);
  process.exitCode = 1;
});
