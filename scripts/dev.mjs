#!/usr/bin/env node

/**
 * Development script for pi-desktop.
 *
 * Uses Vite's built-in dev server for the renderer and automatically
 * starts Electron via the vite-plugin-electron configuration in vite.config.ts.
 *
 * Usage:
 *   node scripts/dev.mjs
 *   npm run dev
 */

import { spawn } from 'child_process'
import { resolve } from 'path'

const root = resolve(import.meta.dirname, '..')

console.log('[dev] Starting pi-desktop development environment...\n')

const vite = spawn('npx', ['vite', '--port', '5173'], {
  cwd: root,
  stdio: 'inherit',
  env: {
    ...process.env,
    NODE_ENV: 'development',
  },
})

vite.on('error', (err) => {
  console.error('[dev] Failed to start Vite:', err.message)
  process.exit(1)
})

vite.on('exit', (code) => {
  console.log(`[dev] Vite exited with code ${code}`)
  process.exit(code ?? 0)
})

// Handle termination signals
process.on('SIGINT', () => vite.kill('SIGINT'))
process.on('SIGTERM', () => vite.kill('SIGTERM'))
