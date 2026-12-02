#!/usr/bin/env node
import { dirname } from 'node:path'
import process from 'node:process'
import { defineCommand, runMain } from 'citty'
import open from 'open'
import { buildLaunchUrl } from './build-launch-url.ts'
import { resolveTarget } from './resolve-target.ts'
import { assertTargetInsideRoots, checkHealth, fetchRoots, waitForHealth } from './server-probe.ts'
import { findComposeFile, isDockerAvailable, startDockerServer } from './start-docker.ts'
import { startLocalServer } from './start-local.ts'
import { loadOrCreateToken } from './token-store.ts'

const DEFAULT_PORT = 47615

function parsePort(raw: string | undefined): number {
  const value = raw ?? process.env.JGROVE_PORT ?? String(DEFAULT_PORT)
  if (!/^\d+$/.test(value))
    throw new Error(`Invalid port: ${value}`)
  const port = Number(value)
  if (port < 1 || port > 65535)
    throw new Error(`Port out of range (1-65535): ${value}`)
  return port
}

async function runCli(args: { path: string, local: boolean, port?: string, open: boolean }): Promise<void> {
  const port = parsePort(args.port)
  const target = await resolveTarget(args.path)
  const token = process.env.JGROVE_TOKEN || await loadOrCreateToken()
  const composeFile = args.local
    ? undefined
    : findComposeFile()
  const fallbackRoot = target.kind === 'directory'
    ? target.path
    : dirname(target.path)

  if (await checkHealth(port)) {
    const roots = await fetchRoots(port, token)
    assertTargetInsideRoots(target, roots)
  }
  else if (composeFile && await isDockerAvailable()) {
    await startDockerServer({
      composeFile,
      fallbackRoot,
      port,
      token,
    })
    await waitForHealth(port)
    const roots = await fetchRoots(port, token)
    assertTargetInsideRoots(target, roots)
  }
  else {
    startLocalServer({ port, token, target })
    await waitForHealth(port)
  }

  const url = buildLaunchUrl({ port, token, target })
  if (args.open)
    await open(url)
  else
    process.stdout.write(`${url}\n`)
}

const main = defineCommand({
  meta: {
    name: 'jgrove',
    description: 'Open json-grove in the browser on a JSON file or folder',
  },
  args: {
    path: {
      type: 'positional',
      description: 'File or folder to open',
      default: '.',
      required: false,
    },
    local: {
      type: 'boolean',
      default: false,
      description: 'Start a local Node server instead of Docker',
    },
    port: {
      type: 'string',
      description: 'Server port (defaults to JGROVE_PORT or 47615)',
    },
    open: {
      type: 'boolean',
      default: true,
      description: 'Open json-grove in the browser',
      negativeDescription: 'Print the URL instead of opening the browser',
    },
  },
  async run({ args }) {
    try {
      await runCli(args)
    }
    catch (error) {
      const message = error instanceof Error
        ? error.message
        : String(error)
      process.stderr.write(`${message}\n`)
      process.exit(1)
    }
  },
})

void runMain(main)
