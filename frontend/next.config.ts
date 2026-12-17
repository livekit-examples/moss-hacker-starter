import type { NextConfig } from 'next';

// Add config options here: https://nextjs.org/docs/app/api-reference/config/next-config-js
const nextConfig: NextConfig = {
  // Stop `next dev` from generating an AGENTS.md file.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
