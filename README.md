# Caching Proxy CLI

A lightweight, zero-dependency Command Line Interface (CLI) tool built with Node.js that starts a caching proxy server. It forwards incoming HTTP requests to a specified origin server, caches the responses, and serves subsequent identical requests directly from the cache to drastically reduce latency and network overhead.

This project is a practical implementation of the caching proxy server project from [roadmap.sh](https://roadmap.sh/projects/caching-server).

---

## Features

- **Proxy Forwarding:** Transparently forwards incoming `GET` requests to any target origin server.
- **Intelligent Caching:** Caches successful (`200 OK`) responses locally in a JSON file database.
- **Cache Headers:** Injects a custom `X-Cache` header (`HIT` or `MISS`) into responses so you can easily track cache behavior.
- **Persistent Storage:** Cache survives proxy server restarts.
- **Cache Management:** Built-in CLI command to quickly clear and flush the cache.
- **Zero Dependencies:** Built entirely using native Node.js core modules (`http`, `fs`, and `path`).

---

# Installation & Setup

## Prerequisites

- Node.js **v18.0.0** or higher

## 1. Clone & Initialize

Clone your repository (or navigate to your project folder).

Ensure your `package.json` contains:

```json
{
  "name": "caching-proxy",
  "version": "1.0.0",
  "type": "module",
  "bin": {
    "caching-proxy": "./index.js"
  }
}
```

---

## 2. Make the Command Executable (macOS/Linux)

Before linking, give the script execution permission:

```bash
chmod +x index.js
```

Then create the global CLI link:

```bash
npm link
```

### Apple Silicon (M1/M2/M3) Users

If `caching-proxy` is not found after running `npm link`, ensure your Homebrew binary path is added to your shell profile (`~/.zshrc`):

```bash
export PATH="/opt/homebrew/bin:$PATH"
```

Reload your shell:

```bash
source ~/.zshrc
```

---

# 📖 Usage

## Start the Proxy Server

Start the proxy by specifying the local port and origin server.

```bash
caching-proxy --port <number> --origin <url>
```

### Example

```bash
caching-proxy --port 3000 --origin http://dummyjson.com
```

---

## Clear the Cache

Remove all cached responses from disk.

```bash
caching-proxy --clear-cache
```

---

# 🧪 Testing the Proxy

Assuming the proxy is running on **port 3000** and forwarding requests to **http://dummyjson.com**.

## Test 1: First Request (Cache MISS)

```bash
curl -I http://localhost:3000/products
```

### Expected Response

```http
HTTP/1.1 200 OK
content-type: application/json; charset=utf-8
...
X-Cache: MISS
```

The proxy forwarded the request to the origin server because no cached entry existed.

---

## Test 2: Second Request (Cache HIT)

Run the exact same command again:

```bash
curl -I http://localhost:3000/products
```

### Expected Response

```http
HTTP/1.1 200 OK
content-type: application/json; charset=utf-8
...
X-Cache: HIT
```

This time the proxy served the response directly from the local cache without contacting the origin server.

---

# How It Works

### 1. Request Interception

The proxy listens for incoming HTTP requests on the port specified by `--port`.

---

### 2. Cache Key Generation

For every incoming request, the proxy uses the URL path (for example, `/products`) as the cache key and checks whether a matching response already exists in the local cache.

---

### 3. Cache Lookup

#### Cache HIT

If a cached response exists:

- Read the response from the local cache.
- Add the header:

```http
X-Cache: HIT
```

- Return the cached response immediately.

---

#### Cache MISS

If no cached response exists:

1. Forward the request to the origin server using Node's `http.request()`.
2. Wait for the origin response.
3. If the response status is `200 OK`:
   - Store the response body and headers in `.proxy-cache.json`.
   - Add the header:

```http
X-Cache: MISS
```

4. Return the response to the client.
