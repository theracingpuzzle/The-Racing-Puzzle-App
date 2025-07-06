import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  if (!stored || !stored.includes('.')) {
    return false;
  }
  const [hashed, salt] = stored.split(".");
  if (!hashed || !salt) {
    return false;
  }
  try {
    const hashedBuf = Buffer.from(hashed, "hex");
    const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
    if (hashedBuf.length !== suppliedBuf.length) {
      return false;
    }
    return timingSafeEqual(hashedBuf, suppliedBuf);
  } catch (error) {
    console.error("Password comparison error:", error);
    return false;
  }
}

export function setupAuth(app: Express) {
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || 'dev-session-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false, // Set to true in production with HTTPS
      maxAge: 7 * 24 * 60 * 60 * 1000, // 1 week
    },
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        console.log("Login attempt for username:", username);
        const user = await storage.getUserByUsername(username);
        console.log("Found user:", user ? `${user.username} (${user.email}) - password starts with: ${user.password?.substring(0, 10)}...` : "none");

        if (!user) {
          console.log("Login failed - user not found");
          return done(null, false);
        }

        // Check password - handle both plain text (for test user) and hashed passwords
        console.log("Checking password - provided:", password.substring(0, 3) + "...");
        console.log("Stored password format:", user.password.includes('.') ? "hashed" : "plain text");
        
        const isValidPassword = password === user.password || await comparePasswords(password, user.password);
        
        if (!isValidPassword) {
          console.log("Login failed - wrong password");
          return done(null, false);
        } else {
          console.log("Login successful for user:", user.username);
          return done(null, user);
        }
      } catch (error) {
        console.log("Login error:", error);
        return done(error);
      }
    }),
  );
  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  app.post("/api/register", async (req, res, next) => {
    try {
      console.log("Registration attempt with data:", { username: req.body.username, email: req.body.email });
      const { username, email, password } = req.body;
      
      if (!username || !email || !password) {
        console.log("Registration failed - missing fields");
        return res.status(400).json({ message: "All fields are required" });
      }

      if (password.length < 6) {
        console.log("Registration failed - password too short");
        return res.status(400).json({ message: "Password must be at least 6 characters" });
      }

      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        console.log("Registration failed - username already exists:", username);
        return res.status(400).json({ message: "Username already exists" });
      }

      // Hash password for all new users
      const hashedPassword = await hashPassword(password);
      console.log("Creating user with hashed password");
      
      const user = await storage.createUser({
        username,
        email,
        password: hashedPassword,
        initials: username.substring(0, 2).toUpperCase(),
      });

      console.log("User created successfully:", { id: user.id, username: user.username });

      req.login(user, (err) => {
        if (err) {
          console.error("Login after registration failed:", err);
          return next(err);
        }
        console.log("New user registered and logged in:", user.username);
        res.status(201).json({
          id: user.id,
          username: user.username,
          email: user.email,
          initials: user.initials,
        });
      });
    } catch (error) {
      console.error("Registration error:", error);
      next(error);
    }
  });

  app.post("/api/login", (req, res, next) => {
    console.log("Login request body:", req.body); // Add this line
    passport.authenticate("local")(req, res, next);
  }, (req, res) => {
    const user = req.user as SelectUser;
    res.status(200).json({
      id: user.id,
      username: user.username,
      email: user.email,
      initials: user.initials,
    });
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as SelectUser;
    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      initials: user.initials,
    });
  });
}

export function isAuthenticated(req: any, res: any, next: any) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
}

