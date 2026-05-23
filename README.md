# pi-desktop

Desktop GUI for [pi coding agent](https://github.com/badlogic/pi-mono) — Electron + React + Vite

![Tests](https://img.shields.io/badge/tests-154%20passing-brightgreen)

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check
npm run typecheck

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full architecture, component tree, IPC design, and development principles.

## Testing

| Layer | Tool | Coverage |
|-------|------|----------|
| Unit tests (stores) | Vitest + Zustand | 4 stores |
| Unit tests (hooks) | Vitest + @testing-library/react | 4 hooks |
| Unit tests (services) | Vitest | SettingsService |
| Unit tests (IPC handlers) | Vitest + mock-electron | 5 handler modules |
| Unit tests (SDK bridge) | Vitest + mock-pi-sdk | SessionBridge |
| Unit tests (model provider) | Vitest + mock-pi-sdk | ModelProvider |

```bash
# Run all tests
npm test

# Run with coverage report
npm run test:coverage

# Run in CI mode (verbose output)
npm run test:ci
```
