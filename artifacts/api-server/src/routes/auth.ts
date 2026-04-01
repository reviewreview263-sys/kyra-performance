import { Router, type Request, type Response, type NextFunction } from "express";
import passport from "../lib/auth";
import { getStaffList } from "../lib/auth";

const router = Router();

router.get("/auth/google", passport.authenticate("google", { scope: ["email", "profile"] }));

function getRedirectOrigin(req: Request): string {
  const host = req.get("host") ?? req.get("x-forwarded-host") ?? process.env["REPLIT_DEV_DOMAIN"] ?? "localhost";
  const proto = req.get("x-forwarded-proto") ?? (req.secure ? "https" : "http");
  return `${proto}://${host}`;
}

router.get(
  "/auth/callback/google",
  (req: Request, res: Response, next: NextFunction) => {
    const origin = getRedirectOrigin(req);
    passport.authenticate(
      "google",
      (err: any, user: Express.User | false) => {
        if (err) return next(err);
        if (!user) {
          return res.redirect(`${origin}/login?error=not_registered`);
        }
        req.logIn(user, (loginErr) => {
          if (loginErr) return next(loginErr);
          return res.redirect(`${origin}/`);
        });
      }
    )(req, res, next);
  }
);

router.get("/auth/user", (req: Request, res: Response) => {
  if (req.isAuthenticated() && req.user) {
    const u = req.user as Express.User;
    res.json({ userId: u.id, name: u.name, role: u.role, dept: u.dept, mgr: u.mgr, email: u.email });
  } else {
    res.json({ userId: null });
  }
});

router.post("/auth/logout", (req: Request, res: Response, next: NextFunction) => {
  req.logout((err) => {
    if (err) return next(err);
    res.json({ ok: true });
  });
});

if (process.env.NODE_ENV !== "production") {
  router.get("/auth/dev-staff", async (_req: Request, res: Response) => {
    try {
      const staff = await getStaffList();
      res.json(staff);
    } catch {
      res.json([]);
    }
  });

  router.post("/auth/dev-login/:userId", async (req: Request, res: Response, next: NextFunction) => {
    try {
      const staff = await getStaffList();
      const user = staff.find((s) => s.id === req.params.userId);
      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }
      req.logIn(user, (err) => {
        if (err) return next(err);
        res.json({ ok: true });
      });
    } catch (err) {
      next(err);
    }
  });
}

export default router;
