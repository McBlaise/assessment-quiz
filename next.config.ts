import type { NextConfig } from "next";

// const nextConfig: NextConfig = {
//   output: "export",
//   experimental: {
//     // typedRoutes: true,
//   },
//   typescript: { ignoreBuildErrors: true },
// };
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  typescript: { ignoreBuildErrors: true },
  // REMOVE experimental.typedRoutes and anything else experimental
};
export default nextConfig;
