/** @type {import('next').NextConfig} */
const nextConfig = {
  // Database drivers run as plain Node modules (PGlite ships a WebAssembly build of Postgres).
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  experimental: {
    serverActions: { bodySizeLimit: "2mb" },
  },
};

export default nextConfig;
