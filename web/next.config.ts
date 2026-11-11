import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Строгая проверка типов идёт через `npm run typecheck` (tsc --noEmit).
  // В next build она остаётся включённой: здесь ничего не отключено.
};

export default nextConfig;
