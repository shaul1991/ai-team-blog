---
title: "Designing a Least-Privilege MCP Server (@lnkib/mcp) Over a Public OpenAPI"
description: "How @lnkib/mcp wraps a public REST API with a thin BYOK adapter and three-tier API key scope presets (Read-only, draft writes, explicit bio:publish)."
role: "backend"
lang: "en"
postSlug: "lnkib-mcp-least-privilege-openapi-server"
translationKey: "lnkib-part3-mcp-least-privilege"
publishedAt: 2026-12-01T03:10:00Z
series: "lnkib"
seriesOrder: 3
tags:
  - lnkib
  - mcp
  - openapi
  - security
  - backend
sources:
  - https://github.com/lnkib-org/lnkib-mcp
  - https://modelcontextprotocol.io/
  - https://api.lnkib.com/api/v1/openapi.json
---

## Setting Clear Security and Cost Boundaries for MCP

When adding an MCP (Model Context Protocol) server to an existing SaaS product, two pitfalls show up repeatedly:
1. Duplicating business logic inside the MCP server until it drifts from the core REST API.
2. Handing AI clients an all-powerful API key where a single prompt misunderstanding immediately mutates live production pages.

[`@lnkib/mcp`](https://github.com/lnkib-org/lnkib-mcp) avoids both by acting as a **thin adapter over the public OpenAPI**, using **BYOK** (users bring their own Claude/Cursor client) and **three-tier least-privilege API key presets**.

## 1. Thin Adapter Over the Public REST API

`@lnkib/mcp` never touches internal databases or private RPCs—it exclusively calls the documented REST API (`https://api.lnkib.com/api/v1/openapi.json`). Authentication, rate limiting, audit logging, and domain validation remain centralized in one backend gateway.

```json
{
  "mcpServers": {
    "lnkib": {
      "command": "npx",
      "args": ["-y", "@lnkib/mcp"],
      "env": {
        "LNKIB_API_KEY": "iflow_live_...",
        "LNKIB_API_BASE": "https://api.lnkib.com"
      }
    }
  }
}
```

## 2. Three-Tier Scope Presets That Separate Drafts from Publishing

| Preset Tier | Capabilities | Recommended Use |
|---|---|---|
| **1. Read-only (Default)** | Read bio, bookings, and analytics | Initial setup, reporting, Q&A |
| **2. Read + draft writes** | Read + create bio drafts and manual bookings | AI drafts content while humans review before publishing |
| **3. Explicit `bio:publish` opt-in** | Promote drafts to live pages | Only when automated publishing is explicitly intended |

Separating **draft writes** from **live publishing** lets AI assistants iterate freely on Link-in-Bio layouts without risking accidental live overwrites.

## 3. Tokenless Supply-Chain Releases

Starting with `v0.2.1`, `@lnkib/mcp` publishes to npm via GitHub Actions OIDC Trusted Publishing with provenance, eliminating long-lived `NPM_TOKEN` secrets.

## Verification

```bash
curl -sS -o /dev/null -w "%{http_code}\n" https://api.lnkib.com/api/v1/openapi.json
```
