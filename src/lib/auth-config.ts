// Small, import-anywhere flags describing which sign-in methods are live.
// Google is the real path; the guest demo login exists so the app runs with
// zero OAuth setup in local dev (and is refused in production once Google is
// configured).

export const googleConfigured =
  !!process.env.AUTH_GOOGLE_ID && !!process.env.AUTH_GOOGLE_SECRET;

export const guestEnabled =
  process.env.NODE_ENV !== "production" || !googleConfigured;

export const GUEST_EMAIL = "guest@faceangle.local";
