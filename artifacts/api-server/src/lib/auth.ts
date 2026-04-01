import passport from "passport";
import { Strategy as GoogleStrategy, Profile } from "passport-google-oauth20";
import { db } from "@workspace/db";
import { perfDataTable } from "@workspace/db/schema";
import { and, eq } from "drizzle-orm";

declare global {
  namespace Express {
    interface User {
      id: string;
      name: string;
      role: string;
      dept: string;
      mgr: string | null;
      email?: string;
    }
  }
}

const SYSTEM_ID = "system";

const DEFAULT_STAFF: Express.User[] = [
  { id: "u1", name: "Sarah Chen",   role: "Client Solutions – CSM", dept: "Client Solutions", mgr: null },
  { id: "u2", name: "James Okafor", role: "Client Solutions – CSM", dept: "Client Solutions", mgr: "u1" },
  { id: "u3", name: "Lily Tan",     role: "Client Solutions – CSM", dept: "Client Solutions", mgr: "u1" },
  { id: "u4", name: "Marcus Webb",  role: "Campaign Manager – CM",  dept: "Campaigns",        mgr: null },
  { id: "u5", name: "Priya Shah",   role: "Campaign Manager – CM",  dept: "Campaigns",        mgr: "u4" },
  { id: "u6", name: "Tom Blake",    role: "Campaign Manager – CM",  dept: "Campaigns",        mgr: "u4" },
];

export async function getStaffList(): Promise<Express.User[]> {
  return getStaff();
}

async function getStaff(): Promise<Express.User[]> {
  try {
    const rows = await db
      .select()
      .from(perfDataTable)
      .where(and(eq(perfDataTable.personId, SYSTEM_ID), eq(perfDataTable.dataType, "admin_staff")))
      .limit(1);
    const list = (rows[0]?.data as any)?.list;
    return Array.isArray(list) && list.length > 0 ? list : DEFAULT_STAFF;
  } catch {
    return DEFAULT_STAFF;
  }
}

passport.serializeUser((user: Express.User, done) => {
  if (user.id.startsWith("g_")) {
    done(null, JSON.stringify(user));
  } else {
    done(null, user.id);
  }
});

passport.deserializeUser(async (data: string, done) => {
  try {
    if (data.startsWith("{")) {
      try {
        done(null, JSON.parse(data) as Express.User);
        return;
      } catch {}
    }
    const staff = await getStaff();
    const user = staff.find((s) => s.id === data) ?? null;
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

const devDomain = process.env["REPLIT_DEV_DOMAIN"] ?? "localhost";
const callbackURL =
  process.env["GOOGLE_CALLBACK_URL"] ??
  `https://${devDomain}/api/auth/callback/google`;

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env["GOOGLE_CLIENT_ID"]!,
      clientSecret: process.env["GOOGLE_CLIENT_SECRET"]!,
      callbackURL,
    },
    async (
      _accessToken: string,
      _refreshToken: string,
      profile: Profile,
      done: (err: any, user?: Express.User | false) => void
    ) => {
      try {
        const email = profile.emails?.[0]?.value?.toLowerCase();
        if (!email) {
          done(null, false);
          return;
        }
        const staff = await getStaff();
        const user = staff.find((s) => s.email?.toLowerCase() === email);
        if (user) {
          done(null, user);
          return;
        }
        // Not yet linked to a staff record — allow in so they can link via /setup
        done(null, {
          id: `g_${profile.id}`,
          name: profile.displayName || email.split("@")[0],
          role: "",
          dept: "",
          mgr: null,
          email,
        });
      } catch (err) {
        done(err);
      }
    }
  )
);

export default passport;
