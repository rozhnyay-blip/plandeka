import fs from "node:fs";
import path from "node:path";
import express, { type Express, type Request } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { logger } from "./lib/logger";
import { tentPageHandler } from "./lib/tent-pages";

const app: Express = express();

app.set("trust proxy", true);

// One host for search engines: www.<domain> → <domain> (from SITE_URL).
app.use((req, res, next) => {
  const site = process.env.SITE_URL?.trim();
  if (site && req.hostname.startsWith("www.")) {
    try {
      const target = new URL(site);
      if (req.hostname === `www.${target.hostname}`) {
        res.redirect(301, `${target.origin}${req.originalUrl}`);
        return;
      }
    } catch {
      // Malformed SITE_URL — serve as usual.
    }
  }
  next();
});

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

const useClerkProxy = Boolean(
  process.env.REPL_ID || process.env.CLERK_USE_PROXY === "true",
);

if (useClerkProxy) {
  app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
}

app.use(cors({ credentials: true, origin: true }));
app.use(express.json({ limit: "200kb" }));
app.use(express.urlencoded({ extended: true }));

// Local/self-hosted runs may not have real Clerk keys yet (placeholders from
// .env.example). Skip Clerk then so the public storefront API still works;
// owner-only routes stay protected because requireOwner cannot authenticate.
const clerkConfigured =
  useClerkProxy ||
  (Boolean(process.env.CLERK_SECRET_KEY) &&
    !/replace_me/.test(process.env.CLERK_PUBLISHABLE_KEY ?? "replace_me"));

if (clerkConfigured) {
  app.use(
    clerkMiddleware((req) => ({
      publishableKey: useClerkProxy
        ? publishableKeyFromHost(
            getClerkProxyHost(req) ?? "",
            process.env.CLERK_PUBLISHABLE_KEY,
          )
        : process.env.CLERK_PUBLISHABLE_KEY,
    })),
  );
} else {
  logger.warn(
    "Clerk keys are not configured — owner sign-in (/admin) is disabled.",
  );
}

app.use("/api", router);

// Standalone / self-hosted mode: serve the built storefront directly from this server.
const shouldServeStatic =
  process.env.SERVE_STATIC === "true" ||
  (process.env.NODE_ENV === "production" && !process.env.REPL_ID);

if (shouldServeStatic) {
  const candidates = [
    path.resolve(process.cwd(), "artifacts/tent-shop/dist/public"),
    path.resolve(process.cwd(), "..", "tent-shop", "dist/public"),
  ];
  const publicDir = candidates.find((dir) =>
    fs.existsSync(path.join(dir, "index.html")),
  );

  if (publicDir) {
    const publicOrigin = (req: Request) =>
      (process.env.SITE_URL?.trim() || `${req.protocol}://${req.get("host")}`).replace(
        /\/+$/,
        "",
      );

    app.get("/robots.txt", (req, res) => {
      const origin = publicOrigin(req);
      res
        .type("text/plain; charset=utf-8")
        .send(
          [
            "User-agent: *",
            "Allow: /",
            "Disallow: /admin",
            "Disallow: /checkout",
            "Disallow: /order/",
            "Disallow: /sign-in",
            "Disallow: /sign-up",
            "",
            `Sitemap: ${origin}/sitemap.xml`,
            "",
          ].join("\n"),
        );
    });

    app.get("/sitemap.xml", (req, res) => {
      const origin = publicOrigin(req);
      res
        .type("application/xml; charset=utf-8")
        .send(
          `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap>\n    <loc>${origin}/api/sitemap.xml</loc>\n  </sitemap>\n</sitemapindex>\n`,
        );
    });

    app.use(
      "/assets",
      express.static(path.join(publicDir, "assets"), {
        immutable: true,
        maxAge: "1y",
      }),
    );

    app.use(express.static(publicDir, { index: false }));

    const indexHtmlPath = path.join(publicDir, "index.html");
    const rawIndexHtml = fs.readFileSync(indexHtmlPath, "utf8");
    const siteUrl = process.env.SITE_URL?.trim().replace(/\/+$/, "");
    const indexHtml = siteUrl
      ? rawIndexHtml.replaceAll("https://tenteka.com.ua", siteUrl)
      : rawIndexHtml;

    // Size hubs and density pages get their own tags, JSON-LD and content.
    app.get("/tent/:slug", tentPageHandler(indexHtml, publicOrigin));

    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api")) {
        next();
        return;
      }
      res.type("text/html; charset=utf-8").send(indexHtml);
    });
  }
}

export default app;
