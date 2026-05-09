/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 'standalone' produces a self-contained .next/standalone server we can copy
  // into a tiny prod container instead of shipping all of node_modules.
  output: "standalone",
};

module.exports = nextConfig;
