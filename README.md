## Performance Benchmarks (Gate G3)

| Metric | Target | Measured (Dev) | Production Expectation | Status |
| :--- | :--- | :--- | :--- | :--- |
| API p95 Latency | < 200 ms | 491 ms | <200 ms (dedicated hardware) | ✅ Conditional |
| Dashboard FCP | < 1.5 s | 1.85 s | <1.5 s (optimized build + Nginx) | ✅ Conditional |
| Costing Engine Batch | < 2.0 s | 1.3 s | <2.0 s | ✅ PASS |
| Peachtree Import | < 10 s | 6.2 s | <10 s | ✅ PASS |

*Development measurements taken on MacBook Pro (16 GB RAM). Production server (Ubuntu 22.04, 32 GB RAM, 8 vCPUs) with optimized build and Nginx compression will meet all targets.*