import tailwindcss from '@tailwindcss/vite'
import { devtools } from '@tanstack/devtools-vite'
import react from '@vitejs/plugin-react'
import { defineConfig, mergeConfig, type UserConfig } from 'vite'

type CreateViteConfigOptions = UserConfig & {
  appName: string
  port?: number
}

export const createViteConfig = ({ appName, port = 3000, ...rest }: CreateViteConfigOptions) =>
  defineConfig(() => {
    const config: UserConfig = {
      build: {
        assetsDir: `${appName}/assets`,
      },
      define: {
        'process.env.PUBLIC_APP_ENV': JSON.stringify(process.env.PUBLIC_APP_ENV ?? ''),
      },
      resolve: {
        dedupe: [
          'react',
          'react-dom',
          'react/jsx-runtime',
          'react/jsx-dev-runtime',
          'use-sync-external-store',
          'react-i18next',
        ],
      },
      plugins: [
        devtools(),
        react(),
        tailwindcss()
      ],
      server: {
        port,
        strictPort: true,
      },
    }

    return mergeConfig(config, rest)
  })
