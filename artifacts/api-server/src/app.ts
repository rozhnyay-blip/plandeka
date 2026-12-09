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

const app: Express = express();

app.set("trust proxy", true);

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

    app.use((req, res, next) => {
      if (req.method !== "GET" || req.path.startsWith("/api")) {
        next();
        return;
      }
      const siteUrl = process.env.SITE_URL?.trim().replace(/\/+$/, "");
      const html = siteUrl
        ? rawIndexHtml.replaceAll(
            "https://maghazin-tientiv-plandeka.replit.app",
            siteUrl,
          )
        : rawIndexHtml;
      res.type("text/html; charset=utf-8").send(html);
    });
  }
}

export default app;
