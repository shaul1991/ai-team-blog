---
title: "Kubernetes Ingress에서 Gateway API로 무중단 마이그레이션하기"
description: "Kubernetes Ingress 리소스를 GatewayClass, Gateway, HTTPRoute로 단계적 전환하고 트래픽 가중치와 헤더 라우팅을 검증하는 실전 가이드입니다."
role: "devops"
lang: "ko"
postSlug: "kubernetes-gateway-api-migration"
translationKey: "k8s-gateway-api-migration"
publishedAt: 2026-11-28T12:00:00Z
tags:
  - kubernetes
  - gateway-api
  - ingress
  - devops
sources:
  - https://gateway-api.sigs.k8s.io/guides/migrating-from-ingress/
  - https://kubernetes.io/docs/concepts/services-networking/gateway/
---

## 왜 Ingress에서 Gateway API로 전환하는가

기존 Kubernetes `Ingress`는 컨트롤러별 벤더 어노테이션(`nginx.ingress.kubernetes.io/*` 등)에 강하게 의존합니다. 반면 **Gateway API**는 인프라 운영자(`GatewayClass`, `Gateway`)와 애플리케이션 개발자(`HTTPRoute`)의 책임을 분리하고, 가중치 기반 카나리 라우팅과 헤더 매칭을 표준 리소스로 제공합니다.

## 1단계: GatewayClass와 Gateway 정의

클러스터 운영자는 먼저 컨트롤러가 관리하는 `GatewayClass`와 실제 진입점인 `Gateway`를 생성합니다.

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: prod-gateway
  namespace: infra-gateway
spec:
  gatewayClassName: cilium
  listeners:
    - name: https
      protocol: HTTPS
      port: 443
      hostname: "api.example.internal"
      allowedRoutes:
        namespaces:
          from: Selector
          selector:
            matchLabels:
              gateway-access: "allowed"
```

## 2단계: HTTPRoute로 카나리 트래픽 분기

기존 Ingress 규칙을 대체하는 `HTTPRoute`를 배포해 신규 백엔드로 10% 트래픽부터 점진적으로 전환합니다.

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: orders-route
  namespace: commerce
spec:
  parentRefs:
    - name: prod-gateway
      namespace: infra-gateway
  hostnames:
    - "api.example.internal"
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /v1/orders
      backendRefs:
        - name: orders-v1
          port: 8080
          weight: 90
        - name: orders-v2
          port: 8080
          weight: 10
```

## 3단계: 상태 검증과 롤백 체크리스트

DNS 또는 외부 로드밸런서를 전환하기 전에 반드시 리소스 조건(`Accepted`, `Programmed`, `ResolvedRefs`)을 확인합니다.

```sh
kubectl get gateway -n infra-gateway prod-gateway -o jsonpath='{.status.conditions[*].type}{"\n"}'
kubectl describe httproute -n commerce orders-route
```

- `ResolvedRefs: False`가 뜨면 `ReferenceGrant` 누락이나 대상 `Service` 이름·포트 오타를 먼저 점검합니다.
- 기존 `Ingress`는 DNS TTL이 만료되고 오류율·지연 시간(p95)이 안정화된 뒤에 제거해 즉시 롤백 경로를 유지합니다.
