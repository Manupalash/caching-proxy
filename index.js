import http from "http";
import fs from "fs";
import path from "path";

const CACHE_FILE = path.join(process.cwd(), ".proxy-cache.json");

function loadCache() {
  if (!fs.existsSync(CACHE_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(CACHE_FILE, "utf8"));
  } catch {
    return {};
  }
}

function saveCache(cache) {
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2));
}

function clearCache() {
  if (fs.existsSync(CACHE_FILE)) {
    fs.unlinkSync(CACHE_FILE);
  }
  console.log("Cache cleared!");
}

//Parse CLI Arguments
function parseArgs() {
  const args = process.argv.slice(2);
  const options = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--port") options.port = parseInt(args[++i], 10);
    else if (args[i] === "--origin") options.origin = args[++i];
    else if (args[i] === "--clear-cache") options.clearCache = true;
  }
  return options;
}

const options = parseArgs();
if (options.clearCache) {
  clearCache();
  process.exit(0);
}

if (!options.port || !options.origin) {
  console.log("Error: Misssing required arguments");
  console.log(
    'Usage"\n caching-proxy --port <number> --origin <url>\n caching-proxy --clear-cache',
  );
  process.exit(1);
}

const originUrl = options.origin.replace(/\/$/, "");
const cache = loadCache();

const server = http.createServer((req, res) => {
  if (req.method !== "GET") {
    res.writeHead(405, { "Content-Type": "text/plain" });
    return res.end("Method Not Allowed. This proxy only caches GET requests.");
  }

  const cacheKey = req.url;

  // 1. Cache HIT
  if (cache[cacheKey]) {
    console.log(`[CACHE HIT] ${req.url}`);
    const cachedResponse = cache[cacheKey];

    res.writeHead(cachedResponse.statusCode, {
      ...cachedResponse.headers,
      "X-Cache": "HIT",
    });
    return res.end(Buffer.from(cachedResponse.body, "base64"));
  }

  // 2. Cache MISS - Forward request to origin
  console.log(`[CACHE MISS] Forwarding ${req.url} to ${originUrl}`);

  const targetUrl = `${originUrl}${req.url}`;

  const headers = { ...req.headers };
  try {
    const urlObj = new URL(targetUrl);
    headers["host"] = urlObj.host;
  } catch (err) {
    res.writeHead(400, { "Content-Type": "text/plain" });
    return res.end("Invalid Origin URL configuration.");
  }

  const proxyReq = http.request(
    targetUrl,
    { method: "GET", headers },
    (proxyRes) => {
      const chunks = [];

      proxyRes.on("data", (chunk) => chunks.push(chunk));

      proxyRes.on("end", () => {
        const responseBuffer = Buffer.concat(chunks);

        if (proxyRes.statusCode === 200) {
          cache[cacheKey] = {
            statusCode: proxyRes.statusCode,
            headers: proxyRes.headers,
            body: responseBuffer.toString("base64"),
          };
          saveCache(cache);
        }

        res.writeHead(proxyRes.statusCode, {
          ...proxyRes.headers,
          "X-Cache": "MISS",
        });
        res.end(responseBuffer);
      });
    },
  );

  proxyReq.on("error", (err) => {
    console.error(`Proxy Error: ${err.message}`);
    res.writeHead(502, { "Content-Type": "text/plain" });
    res.end("Bad Gateway: Could not reach origin server.");
  });

  proxyReq.end();
});

server.listen(options.port, () => {
  console.log(`Caching Proxy running on http://localhost:${options.port}`);
  console.log(`Forwarding requests to: ${originUrl}`);
});
