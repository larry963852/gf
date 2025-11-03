import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // Permisos para features que piden los iframes de Spotify
          {
            key: 'Permissions-Policy',
            value: [
              'autoplay=(self "https://open.spotify.com")',
              'encrypted-media=(self "https://open.spotify.com")',
              'fullscreen=(self "https://open.spotify.com")',
              'picture-in-picture=(self "https://open.spotify.com")'
            ].join(', ')
          },
          // CSP para permitir solo iframes de Spotify
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "frame-src https://open.spotify.com",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https:",
              "connect-src 'self'"
            ].join('; ')
          }
        ]
      }
    ];
  }
};

export default nextConfig;
