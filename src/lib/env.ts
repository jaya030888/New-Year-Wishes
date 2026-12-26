const optionalString = (name: string): string | undefined => {
  const value = process.env[name]?.trim();
  return value || undefined;
};

const PRODUCTION_APP_URL = "https://new-year-wishes-ten.vercel.app";

export function getPublicEnv() {
  const url = optionalString("NEXT_PUBLIC_SUPABASE_URL");
  const publishableKey =
    optionalString("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") ??
    optionalString("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  // Keep this as a direct property access so Next.js can inline it into client bundles.
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.NODE_ENV === "production" ? PRODUCTION_APP_URL : "http://localhost:3000");

  if (url && !URL.canParse(url)) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL must be a valid URL.");
  }
  if (!URL.canParse(appUrl)) {
    throw new Error("NEXT_PUBLIC_APP_URL must be a valid URL.");
  }

  return {
    appUrl,
    supabaseUrl: url,
    supabasePublishableKey: publishableKey,
    supabaseConfigured: Boolean(url && publishableKey),
  };
}

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("Server environment values cannot be read in browser code.");
  }

  const databaseUrl = optionalString("DATABASE_URL");
  if (databaseUrl && !/^postgres(ql)?:\/\//i.test(databaseUrl)) {
    throw new Error("DATABASE_URL must be a PostgreSQL connection URI.");
  }
  const cronSecret = optionalString("CRON_SECRET");
  if (cronSecret && cronSecret.length < 32) {
    throw new Error("CRON_SECRET must contain at least 32 characters.");
  }

  return {
    ...getPublicEnv(),
    supabaseSecretKey: optionalString("SUPABASE_SECRET_KEY"),
    supabaseServiceRoleKey: optionalString("SUPABASE_SERVICE_ROLE_KEY"),
    databaseUrl,
    emailProvider: optionalString("EMAIL_PROVIDER"),
    emailApiKey: optionalString("EMAIL_API_KEY"),
    emailFrom: optionalString("EMAIL_FROM"),
    aiApiKey: optionalString("AI_API_KEY"),
    cronSecret,
  };
}

export function getSupabaseSetupError() {
  return "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local, then restart the development server.";
}
