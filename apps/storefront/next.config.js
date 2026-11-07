/** @type {import('next').NextConfig} */
const nextConfig = {
  output:
    process.env.VERCEL ||
    process.env.NEXT_STANDALONE === 'false' ||
    (process.platform === 'win32' && process.env.NEXT_STANDALONE !== 'true')
      ? undefined
      : 'standalone',
  reactStrictMode: true,
  transpilePackages: ['@matjary/ui', '@matjary/i18n', '@matjary/money', '@matjary/schemas', '@matjary/themes', '@matjary/eg-geo'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: 'localhost' },
    ],
  },
};

export default nextConfig;
