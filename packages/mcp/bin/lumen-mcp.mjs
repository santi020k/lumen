#!/usr/bin/env node
import { startLumenMcp } from '../dist/index.js'

startLumenMcp({ envStructured: process.env.LUMEN_MCP_STRUCTURED, envTarget: process.env.LUMEN_MCP_TARGET }).catch(
  error => {
    process.stderr.write(`lumen-mcp failed to start: ${String(error)}\n`)

    process.exitCode = 1
  }
)
