const optionalString = (name: string): string | undefined => {
  const value = process.env[name]?.trim();
  return value || undefined;
};

export function getPublicEnv() {
  const url = optionalString("NEXT_PUBLIC_SUPABASE_URL");
  const publishableKey =
    optionalString("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY") ??
    optionalString("NEXT_PUBLIC_SUPABASE_ANON_KEY");

  if (url && !URL.canParse(url)) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL must be a valid URL.");
  }

  return {
    appUrl: optionalString("NEXT_PUBLIC_APP_URL") ?? "http://localhost:3000",
    supabaseUrl: url,
    supabasePublishableKey: publishableKey,
    supabaseConfigured: Boolean(url && publishableKey),
  };
}

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("Server environment values cannot be read in browser code.");
  }

  return {
    ...getPublicEnv(),
    supabaseSecretKey: optionalString("SUPABASE_SECRET_KEY"),
    supabaseServiceRoleKey: optionalString("SUPABASE_SERVICE_ROLE_KEY"),
    databaseUrl: optionalString("DATABASE_URL"),
    emailProvider: optionalString("EMAIL_PROVIDER"),
    emailApiKey: optionalString("EMAIL_API_KEY"),
    emailFrom: optionalString("EMAIL_FROM"),
    aiApiKey: optionalString("AI_API_KEY"),
    cronSecret: optionalString("CRON_SECRET"),
  };
}

export function getSupabaseSetupError() {
  return "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local, then restart the development server.";
}
