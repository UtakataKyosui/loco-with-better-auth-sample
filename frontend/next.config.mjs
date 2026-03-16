/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === "production"

const nextConfig = {
  ...(isProd
    ? {
        // 本番環境（ビルド時）: 静的エクスポートを有効にする
        output: "export",
        distDir: "dist",
      }
    : {
        // 開発環境（next dev時）: バックエンドへのプロキシを設定
        async rewrites() {
          return [
            {
              source: "/api/:path*",
              destination: "http://localhost:5150/api/:path*",
            },
          ]
        },
      }),
}

export default nextConfig
