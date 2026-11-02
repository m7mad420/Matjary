/** @type {import('next').NextConfig} */
const nextConfig = {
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

