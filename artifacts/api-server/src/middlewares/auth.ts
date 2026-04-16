import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.SESSION_SECRET || "agrirecords-secret-2024";

export interface AuthRequest extends Request {
  farmer_id?: number;
  role?: string;
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const token = auth.slice(7);
  if (!token || token.split(".").length !== 3) {
    res.status(401).json({ error: "Malformed token" });
    return;
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET, {
      issuer: "agrirecords",
      audience: "agrirecords-app",
    }) as { farmer_id: number; role: string };
    req.farmer_id = payload.farmer_id;
    req.role = payload.role;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: "Session expired. Please sign in again." });
    } else {
      res.status(401).json({ error: "Invalid token" });
    }
  }
}
