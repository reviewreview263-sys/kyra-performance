import { Router, type Request, type Response, type NextFunction } from "express";
import passport from "../lib/auth";

const router = Router();

router.get("/auth/google", passport.authenticate("google", { scope: ["email", "profile"] }));

router.get(
  "/auth/callback/google",
  (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate(
      "google",
      (err: any, user: Express.User | false) => {
        if (err) return next(err);
        if (!user) {
          return res.redirect(`https://${process.env["REPLIT_DEV_DOMAIN"]}/login?error=not_registered`);
        }
        req.logIn(user, (loginErr) => {
          if (loginErr) return next(loginErr);
          return res.redirect(`https://${process.env["REPLIT_DEV_DOMAIN"]}/`);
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

export default router;
