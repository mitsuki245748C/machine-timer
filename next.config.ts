import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    // 印刷済みの器具QRコードを引き続き使えるようにする。
    return [
      {
        source: "/m/:machineId",
        destination: "/machines/:machineId/check-in",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
