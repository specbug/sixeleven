let userConfig = undefined
try {
  userConfig = await import('./v0-user-next.config')
} catch (e) {
  // ignore error
}

import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // The defaults plus 720 and 1440: a figure on its plate at 1x and 2x, so desktop
    // readers get a file at exactly the size it is drawn
    deviceSizes: [640, 720, 750, 828, 1080, 1200, 1440, 1920, 2048, 3840],
    qualities: [75, 90],
  },
  // Figures and animations in public/images keep their names, so they are not cached
  // forever: a day in the browser, then served from cache while a fresh copy is fetched.
  async headers() {
    return [
      {
        source: '/images/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=2592000' }],
      },
    ]
  },
  // Old URLs that search engines and links still carry: the renamed homelab post, and the
  // PND post whose gallery now lives at /pnd.
  async redirects() {
    return [
      { source: '/blog/old-macbook-new-tricks', destination: '/blog/homelab-jellyfin-proxmox', permanent: true },
      { source: '/blog/post-narrative-depression', destination: '/pnd', permanent: true },
    ]
  },
  turbopack: {
    root: resolve(__dirname),
  },
  experimental: {
    webpackBuildWorker: true,
    parallelServerBuildTraces: true,
    parallelServerCompiles: true,
  },
}

mergeConfig(nextConfig, userConfig)

function mergeConfig(nextConfig, userConfig) {
  if (!userConfig) {
    return
  }

  for (const key in userConfig) {
    if (
      typeof nextConfig[key] === 'object' &&
      !Array.isArray(nextConfig[key])
    ) {
      nextConfig[key] = {
        ...nextConfig[key],
        ...userConfig[key],
      }
    } else {
      nextConfig[key] = userConfig[key]
    }
  }
}

export default nextConfig
