import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev-сервер считает своим адресом localhost, а открывают обычно 127.0.0.1.
  // Без этого списка Next.js блокирует запросы к /_next/* как кросс-доменные.
  allowedDevOrigins: ["127.0.0.1", "localhost", "[::1]"],
};

export default nextConfig;
