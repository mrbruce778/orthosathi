// Hosted deployments must never silently fall back to local demo mode.
if (process.env.VERCEL === "1") {
  for (const name of [
    "API_ORIGIN",
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_KEY",
  ]) {
    if (!process.env[name]) throw new Error(`Missing Vercel variable: ${name}`);
  }
  const api = new URL(process.env.API_ORIGIN);
  if (api.protocol !== "https:" || api.origin !== process.env.API_ORIGIN) {
    throw new Error(
      "API_ORIGIN must be an HTTPS origin without a trailing slash",
    );
  }
}

export default {
  devIndicators: false,
  output: process.env.STANDALONE === "true" ? "standalone" : undefined,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination:
          (process.env.API_ORIGIN || "http://127.0.0.1:8000") + "/api/:path*",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=()" },
        ],
      },
    ];
  },
};
