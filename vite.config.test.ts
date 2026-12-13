import type { ConfigEnv, UserConfig } from 'vite'
import { describe, expect, it } from 'vitest'

import config from './vite.config.ts'

const resolve = (env: ConfigEnv) => (config as (env: ConfigEnv) => UserConfig)(env)

describe('vite config base', () => {
  it('serves the dev server from the root', () => {
    expect(resolve({ command: 'serve', mode: 'development' }).base).toBe('/')
  })

  it('builds for the GitHub Pages project path', () => {
    expect(resolve({ command: 'build', mode: 'production' }).base).toBe('/claude-playground/')
  })

  it('previews the build from the same path it was built for', () => {
    expect(resolve({ command: 'serve', mode: 'production', isPreview: true }).base).toBe('/claude-playground/')
  })
})
