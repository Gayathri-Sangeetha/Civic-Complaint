import { Router, type IRouter, type Response } from "express";
import {
  GetCurrentUserResponse,
  LoginBody,
  LoginResponse,
  LogoutResponse,
  SignupBody,
} from "@workspace/api-zod";
import { connectToMongoDB } from "../lib/mongodb";
import { hashPassword, verifyPassword } from "../lib/password";
import {
  publicUser,
  requireAuth,
  sessionCookieName,
  type AuthenticatedRequest,
} from "../middlewares/auth";
import { UserModel, type UserDocument } from "../models/User";

const router: IRouter = Router();

// This helper stores the logged-in user's id in a signed, http-only cookie.
// Signed cookies help the server notice if a visitor tries to edit the cookie value.
function setSessionCookie(res: Response, userId: string) {
  res.cookie(sessionCookieName, userId, {
    httpOnly: true,
    signed: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60 * 24 * 7,
  });
}

router.post("/auth/signup", async (req, res, next) => {
  try {
    await connectToMongoDB();
    // Zod validates the request body before we create anything in MongoDB.
    const body = SignupBody.parse(req.body);
    const passwordHash = await hashPassword(body.password);

    const user = (await UserModel.create({
      name: body.name,
      email: body.email,
      passwordHash,
      role: body.role || "user",
    })) as UserDocument;

    setSessionCookie(res, user._id.toString());
    res.status(201).json(
      LoginResponse.parse({
        message: "Account created successfully.",
        user: publicUser(user),
      }),
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      res.status(409).json({ message: "An account with this email already exists." });
      return;
    }

    next(error);
  }
});

router.post("/auth/login", async (req, res, next) => {
  try {
    await connectToMongoDB();
    const body = LoginBody.parse(req.body);
    // Emails are stored lowercase, so we lowercase the login email before searching.
    const user = (await UserModel.findOne({
      email: body.email.toLowerCase(),
    })) as UserDocument | null;

    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      res.status(401).json({ message: "Invalid email or password." });
      return;
    }

    setSessionCookie(res, user._id.toString());
    res.json(
      LoginResponse.parse({
        message: "Logged in successfully.",
        user: publicUser(user),
      }),
    );
  } catch (error) {
    next(error);
  }
});

router.post("/auth/logout", (_req, res) => {
  res.clearCookie(sessionCookieName);
  res.json(LogoutResponse.parse({ message: "Logged out successfully." }));
});

router.get("/auth/me", async (req: AuthenticatedRequest, res, next) => {
  try {
    // This route lets the React app restore the current login session on refresh.
    const userId = req.signedCookies?.[sessionCookieName];

    if (!userId) {
      res.json(GetCurrentUserResponse.parse({ user: null }));
      return;
    }

    await connectToMongoDB();
    const user = (await UserModel.findById(userId)) as UserDocument | null;
    res.json(
      GetCurrentUserResponse.parse({
        user: user ? publicUser(user) : null,
      }),
    );
  } catch (error) {
    next(error);
  }
});

router.get("/auth/check", requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.currentUser ? publicUser(req.currentUser) : null });
});

export default router;