/** @type {import('next').NextConfig} */
const nextConfig = {
  // Docker イメージ用に、実行に必要なファイルだけをまとめる（Dockerfile が指定する）。
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  reactCompiler: true,
  compiler: {
    // サーバー側の障害を追えるよう、本番でも console.error は残す。
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error"] } : false,
  },
  async redirects() {
    return [
      {
        source: "/dashboard",
        destination: "/dashboard/default",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
