---
title: "공개 OpenAPI 위에 얹는 최소 권한 MCP 서버(@lnkib/mcp)와 스코프 프리셋 설계"
description: "AI 에이전트에게 서비스 REST API를 안전하게 열어주는 얇은 MCP 래퍼(@lnkib/mcp)의 BYOK 구조와 Read-only·draft·publish 3단계 스코프 프리셋 설계를 정리합니다."
role: "backend"
lang: "ko"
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

## AI 에이전트 연동에서 가장 먼저 정해야 할 경계: 권한과 비용

서비스에 MCP(Model Context Protocol) 서버를 붙일 때 흔히 저지르는 실수는 두 가지입니다.
1. MCP 서버 안에 비즈니스 로직을 중복 구현해 기존 REST API와 규칙이 어긋나는 것
2. 처음부터 읽기·수정·발행·삭제 권한이 모두 열린 슈퍼 키(Super Key)를 발급해 에이전트의 실수가 곧바로 프로덕션 장애로 이어지는 것

[`@lnkib/mcp`](https://github.com/lnkib-org/lnkib-mcp)는 이 두 가지를 피하기 위해 **“공개 OpenAPI 위의 얇은 어댑터 + BYOK + 3단계 최소 권한 스코프 프리셋”**으로 설계했습니다.

## 1. 공개 REST API(OpenAPI) 위의 얇은 MCP 어댑터

`@lnkib/mcp`는 내부 DB나 비공개 RPC를 직접 호출하지 않고, 오직 문서화된 공개 REST API(`https://api.lnkib.com/api/v1/openapi.json`)만 호출합니다.
- **단일 권한 검증 지점**: 인증·레이트 리밋·감사 로그·도메인 검증이 모두 기존 백엔드 API 게이트웨이를 그대로 통과합니다.
- **BYOK(Bring Your Own AI)**: 사용자가 이미 쓰고 있는 Claude, Cursor 등의 AI 클라이언트에서 로컬 `npx -y @lnkib/mcp`로 연결하므로, 서비스는 모델 추론 비용을 떠안지 않고 안전한 연결 통로만 제공합니다.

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

## 2. 사고 반경을 줄이는 3단계 API Key 스코프 프리셋

에이전트에게 처음부터 `publish` 권한을 주면 프롬프트 오해 한 번으로 라이브 Link-in-Bio 페이지가 덮어써질 수 있습니다. 따라서 발급 단계에서 스코프를 **단계적 프리셋**으로 분리합니다.

| 프리셋 단계 | 허용 범위 | 권장 사용 시점 |
|---|---|---|
| **1. Read-only (기본값)** | 바이오·예약·통계 조회만 허용 | 최초 연동 테스트, 리포트·분석 질의 |
| **2. Read + draft writes** | 조회 + 바이오 초안(draft) 생성·수동 예약 추가 | AI에게 초안 작성을 맡기고 사람이 최종 검수할 때 |
| **3. Explicit `bio:publish` opt-in** | 초안을 실제 라이브 페이지로 발행 | 자동 발행 파이프라인을 명시적으로 승인한 경우만 |

핵심은 **“초안 쓰기(draft write)”와 “라이브 발행(publish)”을 별도 스코프로 쪼개는 것**입니다. 이렇게 하면 AI가 바이오 구성을 여러 번 실험해도 실제 방문자에게 노출되는 라이브 화면은 안전하게 보호됩니다.

## 3. OIDC Trusted Publishing 기반 npm 배포

`@lnkib/mcp` 역시 `v0.2.1`부터 장기 `NPM_TOKEN` 없이 GitHub Actions OIDC Trusted Publishing으로 배포하여, 공급망 보안과 패키지 출처 증명(`provenance`)을 함께 확보했습니다.

## 검증 절차

```bash
# 로컬에서 MCP 서버 패키지 실행 가능 여부 확인
npx -y @lnkib/mcp --help 2>&1 || true

# 공개 OpenAPI 스펙 접근 확인
curl -sS -o /dev/null -w "%{http_code}\n" https://api.lnkib.com/api/v1/openapi.json
```
