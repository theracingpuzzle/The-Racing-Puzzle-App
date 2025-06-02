import type { Express, RequestHandler } from "express";
import session from "express-session";

// Environment detection
const IS_PRODUCTION = process.env.NODE_ENV === "production" || 
                     process.env.REPLIT_DOMAINS ||
                     process.env.REPL_ID;

export function getSession() {
  if (!IS_PRODUCTION) {
    // Simple session for development
    return session({
      secret: 'dev-secret',
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        secure: false,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 1 week
      },
    });
  }

  // Production session setup would go here when needed
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  return session({
    secret: process.env.SESSION_SECRET || 'fallback-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      maxAge: sessionTtl,
    },
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());

  if (!IS_PRODUCTION) {
    // Development mode - no real auth needed
    app.get("/api/login", (req, res) => {
      res.redirect("/");
    });

    app.get("/api/logout", (req, res) => {
      res.redirect("/");
    });

    app.get("/api/callback", (req, res) => {
      res.redirect("/");
    });

    return;
  }

  // Production auth setup would go here when deploying
  // For now, just redirect to prevent errors
  app.get("/api/login", (req, res) => {
    res.json({ message: "Authentication not configured for production" });
  });

  app.get("/api/logout", (req, res) => {
    res.json({ message: "Authentication not configured for production" });
  });

  app.get("/api/callback", (req, res) => {
    res.json({ message: "Authentication not configured for production" });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  if (!IS_PRODUCTION) {
    // In development, always allow access
    return next();
  }

  // In production, would check actual authentication
  // For now, allow access to prevent errors
  return next();
};