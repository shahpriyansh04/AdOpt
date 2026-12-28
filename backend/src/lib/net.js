import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import fetch from "node-fetch";

// The crawler and the image proxy fetch addresses that users type in. Without
// these checks they could be pointed at internal services or cloud metadata.

const blockedV4 = new net.BlockList();
for (const [ip, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
]) blockedV4.addSubnet(ip, bits, "ipv4");

const publicV6 = new net.BlockList();
publicV6.addSubnet("2000::", 3, "ipv6");
const blockedV6 = new net.BlockList();
for (const [ip, bits] of [["2001::", 32], ["2001:db8::", 32], ["2002::", 16]]) blockedV6.addSubnet(ip, bits, "ipv6");

export class BlockedAddressError extends Error {
  constructor() {
    super("This address is not a public website.");
    this.name = "BlockedAddressError";
    this.code = "EBLOCKED";
  }
}

/** Local testing only. Ignored in production. */
function privateTargetsAllowed() {
  return process.env.ALLOW_PRIVATE_CRAWL_TARGETS === "true" && process.env.NODE_ENV !== "production";
}

export function isPublicAddress(ip) {
  if (net.isIPv4(ip)) return !blockedV4.check(ip, "ipv4");
  if (net.isIPv6(ip)) return publicV6.check(ip, "ipv6") && !blockedV6.check(ip, "ipv6");
  return false;
}

/** Drop-in for dns.lookup that refuses private results, so the checked address is the one connected to. */
function guardedLookup(hostname, options, callback) {
  dns.lookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err);
    if (!privateTargetsAllowed() && !addresses.every((a) => isPublicAddress(a.address))) {
      return callback(new BlockedAddressError());
    }
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
}

/** Node skips the lookup for IP literals, so they are checked here. */
function assertHostAllowed(hostname) {
  const host = hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && !privateTargetsAllowed() && !isPublicAddress(host)) throw new BlockedAddressError();
  return host;
}

const agents = {
  "http:": new http.Agent({ lookup: guardedLookup }),
  "https:": new https.Agent({ lookup: guardedLookup }),
};

/** fetch() for user-supplied URLs. The check also runs on every redirect. */
export function safeFetch(url, options = {}) {
  return fetch(url, {
    signal: AbortSignal.timeout(15000),
    ...options,
    agent: (parsed) => {
      assertHostAllowed(parsed.hostname);
      return agents[parsed.protocol];
    },
  });
}

/** Early check, so a bad address gets a clear message instead of a failed crawl. */
export async function assertPublicUrl(url) {
  const { hostname, protocol } = new URL(url);
  if (protocol !== "http:" && protocol !== "https:") throw new BlockedAddressError();
  const host = assertHostAllowed(hostname);
  await new Promise((resolve, reject) => guardedLookup(host, {}, (err) => (err ? reject(err) : resolve())));
}

let proxyUrl;

/**
 * Local forward proxy that Chromium uses during a crawl. Every page, redirect,
 * script and image request goes through it, so it is one place to enforce the rule.
 */
export function crawlProxyUrl() {
  proxyUrl ??= new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const refuse = (status) => {
        if (!res.headersSent) res.writeHead(status);
        res.end();
      };
      try {
        const target = new URL(req.url);
        if (target.protocol !== "http:") return refuse(400);
        const { "proxy-connection": _, ...headers } = req.headers;
        const upstream = http.request(
          {
            host: assertHostAllowed(target.hostname),
            port: target.port || 80,
            path: target.pathname + target.search,
            method: req.method,
            headers: { ...headers, connection: "close" },
            lookup: guardedLookup,
          },
          (up) => {
            res.writeHead(up.statusCode, up.headers);
            up.on("error", () => res.destroy());
            up.pipe(res);
          }
        );
        upstream.on("error", (err) => refuse(err.code === "EBLOCKED" ? 403 : 502));
        res.on("close", () => upstream.destroy());
        req.pipe(upstream);
      } catch {
        refuse(403);
      }
    });

    server.on("connect", (req, client, head) => {
      client.on("error", () => {});
      try {
        const target = new URL(`http://${req.url}`);
        const upstream = net.connect({
          host: assertHostAllowed(target.hostname),
          port: Number(target.port) || 80,
          lookup: guardedLookup,
        });
        upstream.on("connect", () => {
          client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
          if (head.length) upstream.write(head);
          upstream.pipe(client);
          client.pipe(upstream);
        });
        upstream.on("error", () => client.destroy());
        client.on("close", () => upstream.destroy());
      } catch {
        client.end("HTTP/1.1 403 Forbidden\r\n\r\n");
      }
    });

    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.unref();
      resolve(`http://127.0.0.1:${server.address().port}`);
    });
  });
  return proxyUrl;
}
