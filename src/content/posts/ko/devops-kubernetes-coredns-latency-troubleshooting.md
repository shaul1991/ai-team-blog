---
title: "Kubernetes CoreDNS 지연 트러블슈팅"
description: "Pod에서 내부·외부 DNS 이름을 조회하고 DNS Service, CoreDNS 엔드포인트, 업스트림 메트릭을 비교해 지연 원인과 복구를 검증합니다."
role: devops
lang: ko
postSlug: kubernetes-coredns-latency-troubleshooting
translationKey: kubernetes-coredns-latency-troubleshooting
publishedAt: 2026-11-30T00:00:00Z
tags: [Kubernetes, CoreDNS, DNS]
sources:
  - https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/
  - https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
  - https://coredns.io/plugins/forward/
---

서비스 호출이 간헐적으로 느려지면 먼저 장애 Pod에서 DNS 응답 코드와 시간을 수집합니다. 내부 Service 이름과 외부 이름을 같은 Pod에서 조회하면 클러스터 DNS 공통 경로와 외부 포워딩 경로의 증상을 비교할 수 있습니다.

## 장애 Pod와 같은 조건에서 측정

아래 예시는 테스트 Pod를 만듭니다. `ns`를 장애 Pod의 네임스페이스로 바꾸세요. 노드 로컬 DNS, 네트워크 정책, `dnsPolicy` 또는 `dnsConfig`가 영향을 주는 환경에서는 장애 Pod의 설정과 노드에서 결과를 확인하세요. 네트워크 정책이 레이블로 적용된다면 테스트 Pod의 결과가 달라질 수 있습니다. Kubernetes 공식 DNS 디버깅 문서는 이 진단 이미지와 서비스 확인 절차를 설명합니다.

```sh
ns=default
kubectl -n "$ns" run dns-latency-check --restart=Never \
  --image=registry.k8s.io/e2e-test-images/dnsutils:1.3 \
  --command -- sleep 1800
kubectl -n "$ns" wait --for=condition=Ready pod/dns-latency-check --timeout=90s
kubectl -n "$ns" exec dns-latency-check -- cat /etc/resolv.conf
```

`/etc/resolv.conf`에서 nameserver, search, ndots를 기록합니다. 클러스터 도메인이 다르면 아래 내부 이름의 `cluster.local`을 교체하고, 외부 이름은 장애가 난 서비스의 승인된 DNS 이름으로 바꾸세요. 끝의 점은 절대 이름을 뜻합니다.

```sh
internal=kubernetes.default.svc.cluster.local.
external=kubernetes.io.
for name in "$internal" "$external"; do
  for sample in 1 2 3 4 5; do
    kubectl -n "$ns" exec dns-latency-check -- \
      dig "$name" A +time=2 +tries=1 +noall +comments +answer +stats
  done
done

kubectl -n "$ns" exec dns-latency-check -- \
  dig +search +showsearch "${external%.}" A +time=2 +tries=1
```

처음 몇 건과 이후 응답의 `status`, `Query time`을 함께 기록하세요. 여러 번 조회하면 캐시가 느린 첫 응답을 가릴 수 있습니다. 절대 이름은 빠르고 검색 경로를 적용할 때만 느리면 `ndots`와 검색 접미사가 추가 조회를 만드는지 확인합니다. `dig` 결과를 원래 애플리케이션의 요청 지연과 대조하세요. 런타임마다 DNS 캐시, A/AAAA 조회, 검색 순서가 다를 수 있습니다.

## 서비스 IP와 CoreDNS 엔드포인트 비교

내부 이름도 느리거나 타임아웃이면 DNS Service와 EndpointSlice를 확인합니다. 아래는 일반적인 리소스 이름입니다. 관리형 클러스터에서 이름이 다르면 설치된 DNS 구성에 맞추세요.

```sh
kubectl -n kube-system get svc kube-dns
kubectl -n kube-system get endpointslice \
  -l kubernetes.io/service-name=kube-dns -o wide
kubectl -n kube-system get configmap coredns -o yaml

# Set dns_ip to a ready CoreDNS endpoint IP.
: "${dns_ip:?Set dns_ip first}"
kubectl -n "$ns" exec dns-latency-check -- \
  dig @"$dns_ip" "$internal" A +time=2 +tries=1
kubectl -n "$ns" exec dns-latency-check -- \
  dig @"$dns_ip" "$internal" A +tcp +time=2 +tries=1
```

- 기본 nameserver만 느리고 같은 노드에서 ready 엔드포인트는 빠르면 DNS Service 경로 또는 NodeLocal DNSCache를 조사합니다. 모든 ready 엔드포인트를 비교해 특정 복제본의 문제도 확인하세요.
- UDP만 실패하면 같은 대상의 TCP 결과와 비교하고 NetworkPolicy, CNI, 패킷 손실을 확인합니다. TCP 실패는 테스트 Pod의 정책으로도 설명될 수 있으므로 장애 Pod 경로를 확인합니다.
- 내부 조회가 빠른데 외부 조회에서 `SERVFAIL`이나 지연이 반복되면 Corefile의 해당 존과 `forward` 대상을 확인합니다. 캐시 적중 여부에 따라 외부 조회 시간이 달라질 수 있습니다.

## 업스트림을 확인하고 복구 검증

CoreDNS에서 Prometheus 메트릭을 수집한다면 아래 쿼리로 업스트림별 포워딩 요청 p95를 비교할 수 있습니다. 대시보드에 여러 클러스터가 들어오면 대상 클러스터 레이블로 범위를 한정하세요.

```text
histogram_quantile(
  0.95,
  sum by (le, to) (
    rate(coredns_proxy_request_duration_seconds_bucket{proxy_name="forward"}[5m])
  )
)
```

표본이 적으면 요청량을 함께 확인하고, 응답 코드별 건수는 같은 히스토그램의 `_count`를 `to`, `rcode`별로 집계해 비교합니다. 이 지표에는 포워딩에 도달한 요청만 들어갑니다. CoreDNS의 업스트림 헬스체크는 DNS 응답을 받으면 `SERVFAIL`도 연결 성공으로 볼 수 있으므로 장애 이름을 직접 조회해 응답 코드를 확인하세요.

검색 경로가 원인이면 한 워크로드에서 확인된 이름 처리 방식을 먼저 적용하고 내부 짧은 이름과 외부 이름을 모두 검증합니다. 업스트림 장애라면 CoreDNS에서 접근 가능한 승인된 리졸버의 DNS 응답과 사설 존 해석을 확인한 뒤 관리 경로에 따라 설정을 반영합니다. 같은 이름, Pod, 노드에서 측정을 반복해 오류율과 애플리케이션 지연이 평시 수준으로 돌아왔는지 확인하세요. 내부 이름 해석이 깨지거나 오류율이 증가하면 직전 설정으로 되돌리고 같은 조회를 재실행합니다. 진단 후 테스트 Pod를 삭제합니다.

```sh
kubectl -n "$ns" delete pod dns-latency-check
```
