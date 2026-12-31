import type { NextConfig } from "next";
import { withBotId } from "botid/next/config";

const nextConfig: NextConfig = {
  // /news was replaced by The Autopilot Log. Permanent (308) redirect for /news and any subpath;
  // query strings (e.g. ?confirmed=1 from old double-opt-in emails) are carried over.
  async redirects() {
    return [{ source: "/news/:path*", destination: "/log", permanent: true }];
  },
};

export default withBotId(nextConfig);
