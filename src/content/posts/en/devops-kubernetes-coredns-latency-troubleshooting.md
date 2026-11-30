---
title: "Troubleshooting CoreDNS latency in Kubernetes"
description: "Compare Pod DNS search behavior, DNS Service and CoreDNS endpoint responses, and upstream metrics to isolate Kubernetes DNS latency and verify recovery."
role: devops
lang: en
postSlug: kubernetes-coredns-latency-troubleshooting
translationKey: kubernetes-coredns-latency-troubleshooting
publishedAt: 2026-11-30T00:00:00Z
tags: [Kubernetes, CoreDNS, DNS]
sources:
  - https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/
  - https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
  - https://coredns.io/plugins/forward/
---

When requests slow down intermittently, capture DNS response codes and latency from the affected workload. Query an internal Service name and an external name from the same Pod to see whether the symptoms extend to the shared cluster DNS path or appear on external forwarding.

## Measure from the affected workload’s network context

The example creates a test Pod. Set `ns` to the affected namespace. If node-local DNS, network policy, `dnsPolicy`, or `dnsConfig` is relevant, confirm the result using the affected Pod’s settings and node. Policies that select Pods by label can make the test Pod behave differently. The Kubernetes DNS debugging guide documents the diagnostic image and Service checks.

```sh
ns=default
kubectl -n "$ns" run dns-latency-check --restart=Never \
  --image=registry.k8s.io/e2e-test-images/dnsutils:1.3 \
  --command -- sleep 1800
kubectl -n "$ns" wait --for=condition=Ready pod/dns-latency-check --timeout=90s
kubectl -n "$ns" exec dns-latency-check -- cat /etc/resolv.conf
```

Record the nameserver, search list, and ndots value from `/etc/resolv.conf`. Replace `cluster.local` if your cluster uses another domain, and choose the approved external DNS name that exhibits the problem. The trailing dot makes a name absolute.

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

Record the `status` and `Query time` of both the first and later responses. Cache hits can hide a slow initial lookup. If the absolute name is fast and only the search test is slow, check whether `ndots` and the search suffixes generate extra queries. Correlate the results with latency in the original application, whose runtime can differ in caching, A/AAAA lookups, and search order.

## Compare the Service IP and CoreDNS endpoints

If internal lookups also stall or time out, inspect the DNS Service and EndpointSlices. The commands use common resource names. Adjust them to match your managed cluster’s DNS installation.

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

- If the default nameserver is slow and a ready endpoint is fast from the same node, investigate the DNS Service path or NodeLocal DNSCache. Compare every ready endpoint to identify replica-specific failures.
- If only UDP fails, compare TCP against the same target and check network policy, CNI, and packet loss. A policy may also block TCP from the test Pod, so check the affected Pod’s path.
- If internal queries are fast and external queries repeatedly return `SERVFAIL` or stall, inspect the matching Corefile zone and its `forward` destinations. External lookup times can vary with cache hits.

## Check upstreams and verify recovery

If Prometheus scrapes CoreDNS, compare p95 forwarding latency by upstream. Where the monitoring system aggregates multiple clusters, filter by the affected cluster’s labels.

```text
histogram_quantile(
  0.95,
  sum by (le, to) (
    rate(coredns_proxy_request_duration_seconds_bucket{proxy_name="forward"}[5m])
  )
)
```

Check request volume when there are few samples. For response-code counts, aggregate the same histogram’s `_count` by `to` and `rcode`. The metric covers requests that reached the forwarding plugin. An upstream health check can treat `SERVFAIL` as a successful exchange, so query the affected name and inspect the response code.

For a search-path issue, apply the confirmed naming change to one workload and verify both short internal names and external names. For an upstream issue, check that approved resolvers are reachable from CoreDNS and correctly resolve private zones before applying changes through your configuration management. Repeat the measurements for the same names, Pods, and nodes and confirm that errors and application latency return to baseline. If internal resolution breaks or errors increase, restore the previous configuration and rerun the probes. Delete the diagnostic Pod after the investigation.

```sh
kubectl -n "$ns" delete pod dns-latency-check
```
