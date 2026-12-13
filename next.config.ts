import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
 serverExternalPackages: ['@prisma/client', 'pg', '@prisma/adapter-pg'],
};

export default nextConfig;
