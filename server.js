import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 10000);
const HOST = "0.0.0.0";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8"
};

function sendJson(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  });
  res.end(JSON.stringify(body));
}

async function searchMusic(url, res) {
  const source = url.searchParams.get("source");
  const q = (url.searchParams.get("q") || "").trim().slice(0, 100);

  if (!q) return sendJson(res, 400, { error: "Enter a search term." });

  try {
    if (source === "youtube") {
      const key = process.env.YOUTUBE_API_KEY;
      if (!key) return sendJson(res, 503, { error: "YOUTUBE_API_KEY environment variable is missing in Render." });

      const api = new URL("https://www.googleapis.com/youtube/v3/search");
      api.search = new URLSearchParams({
        part: "snippet", type: "video", videoEmbeddable: "true",
        maxResults: "18", q, key
      });
      const response = await fetch(api);
      const data = await response.json();
      if (!response.ok) return sendJson(res, response.status, {
        error: data.error?.message || "YouTube search failed."
      });
      const results = (data.items || []).map((v) => ({
        id: v.id.videoId, source: "youtube", title: v.snippet.title,
        artist: v.snippet.channelTitle,
        image: v.snippet.thumbnails?.medium?.url || v.snippet.thumbnails?.default?.url || ""
      }));
      return sendJson(res, 200, { results });
    }

    if (source === "audius") {
      // Audius public discovery endpoint: no developer API key required for this use.
      const api = new URL("https://discoveryprovider.audius.co/v1/tracks/search");
      api.search = new URLSearchParams({ query: q, limit: "18", app_name: "VYORA" });
      const response = await fetch(api, { headers: { Accept: "application/json" } });
      const data = await response.json();
      if (!response.ok || !Array.isArray(data.data)) {
        return sendJson(res, 502, { error: "Audius search is temporarily unavailable. Please try again." });
      }
      const results = data.data
        .filter((track) => track.is_available !== false && track.is_streamable === true && track.stream?.url)
        .map((track) => ({
          id: String(track.id || track.track_id), source: "audius",
          title: track.title || "Untitled track",
          artist: track.user?.name || track.user?.handle || "Unknown artist",
          image: track.artwork?.["480x480"] || track.artwork?.["150x150"] || "",
          audio: track.stream.url,
          duration: Number(track.duration) || 0,
          license: track.license || "Licence not specified",
          url: track.permalink ? `https://audius.co${track.permalink}` : "https://audius.co"
        }));
      return sendJson(res, 200, { results });
    }

    return sendJson(res, 400, { error: "Unknown music source." });
  } catch (error) {
    console.error("Music search error:", error?.message || error);
    return sendJson(res, 502, { error: "Music search is temporarily unavailable. Please try again." });
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (url.pathname === "/api/search") {
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return sendJson(res, 405, { error: "Method not allowed." });
    }
    return searchMusic(url, res);
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { "Allow": "GET, HEAD" });
    return res.end("Method not allowed");
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400);
    return res.end("Bad request");
  }

  if (pathname === "/") pathname = "/index.html";

  const filePath = path.resolve(__dirname, "." + pathname);
  if (!filePath.startsWith(__dirname + path.sep) && filePath !== path.join(__dirname, "index.html")) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not found");
    }

    const contentType = MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    res.writeHead(200, {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": filePath.endsWith("service-worker.js") ? "no-cache" : "public, max-age=3600"
    });

    if (req.method === "HEAD") return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`VYORA listening on ${HOST}:${PORT}`);
});
