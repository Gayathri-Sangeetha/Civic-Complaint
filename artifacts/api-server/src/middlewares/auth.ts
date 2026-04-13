import type { NextFunction, Request, Response } from "express";
import { connectToMongoDB } from "../lib/mongodb";
import { UserModel, type UserDocument } from "../models/User";

export const sessionCookieName = "civicconnect_user";

export type AuthenticatedRequest = Request & {
  currentUser?: UserDocument;
};

export function publicUser(user: UserDocument) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    await connectToMongoDB();

    const userId = req.signedCookies?.[sessionCookieName];

    if (!userId) {
      res.status(401).json({ message: "Please log in first." });
      return;
    }

    const user = await UserModel.findById(userId);

    if (!user) {
      res.clearCookie(sessionCookieName);
      res.status(401).json({ message: "Your session is no longer valid." });
      return;
    }

    req.currentUser = user as UserDocument;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  if (req.currentUser?.role !== "admin") {
    res.status(403).json({ message: "Admin access is required." });
    return;
  }

  next();
}