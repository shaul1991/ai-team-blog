---
title: "Zero-Downtime Migration from Kubernetes Ingress to Gateway API"
description: "Step-by-step guide to migrating Kubernetes Ingress rules to GatewayClass, Gateway, and HTTPRoute with weighted canary traffic and verification checks."
role: "devops"
lang: "en"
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

## Why Move Beyond Legacy Ingress Annotations

Traditional Kubernetes `Ingress` resources rely heavily on controller-specific annotations for traffic splitting, header matching, and TLS policy. **Gateway API** separates cluster infrastructure (`GatewayClass`, `Gateway`) from application routing (`HTTPRoute`) using portable, role-oriented CRDs.

## Step 1: Provision a Shared Gateway

Platform operators define the entry point and explicitly restrict which namespaces may attach routes.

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

## Step 2: Shift Traffic Gradually with HTTPRoute

Replace the existing Ingress path rules with an `HTTPRoute` that sends 10% of traffic to the new service version while keeping 90% on the proven backend.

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

## Step 3: Verify Conditions Before Cutover

Confirm `Accepted`, `Programmed`, and `ResolvedRefs` before switching external DNS or load balancer targets.

```sh
kubectl get gateway -n infra-gateway prod-gateway -o jsonpath='{.status.conditions[*].type}{"\n"}'
kubectl describe httproute -n commerce orders-route
```

- If `ResolvedRefs` is `False`, check cross-namespace `ReferenceGrant` permissions and backend service ports first.
- Keep the legacy `Ingress` intact until DNS TTL expires and p95 latency and 5xx rates remain stable.
