# Backend improvements verification — 5 December 2026

This report covers the two gaps from the backend review: automated delivery through a container registry, and operational observability/caching. It does not claim completion of every BA Must story, KPI, NFR, backup/restore target, or long-term availability target.

## Implemented in the working tree

### Container registry and production CD

- `.github/workflows/ci.yml` runs backend, frontend and production-like container checks before delivery.
- The `publish-images` job builds API and web images and publishes immutable commit-SHA tags plus `latest` tags to GitHub Container Registry (GHCR).
- Railway API and web services are connected directly to `WHYJDM/SteamIRL`, branch `main`, with `source.checkSuites=true`. Railway therefore waits for successful GitHub checks before deploying a pushed commit.
- Deployment does not require a repository token: the Railway GitHub integration performs automatic production delivery.
- NuGet caching, .NET format verification for the business-logic boundary, .NET/NPM dependency audits and a manual `workflow_dispatch` trigger are included.

Registry targets:

- `ghcr.io/whyjdm/steamirl-api:<commit-sha>`
- `ghcr.io/whyjdm/steamirl-web:<commit-sha>`

No Railway token is stored in GitHub or in this repository. The first registry-enabled [GitHub Actions run](https://github.com/WHYJDM/SteamIRL/actions/runs/47536234717) completed successfully. Railway then deployed commit `5143d6b15452675b59721284267d3cbd29c5eeda` successfully as API deployment `fb40309a-0f89-4ac8-bff2-866843ebbeb5` and web deployment `52d33cef-285f-4664-8e03-2127edf848c0`.

The public health, OpenAPI, catalogue and Prometheus endpoints returned HTTP 200 after deployment. `/metrics` exposed both HTTP and process measurements, and the second catalogue request contained an `Age` header. These checks confirm the deployed observability and bounded cache implementation; they do not prove long-term availability targets.

### Monitoring, tracing, metrics and caching

- `SteamIRL.Api/Program.cs` configures OpenTelemetry traces for ASP.NET Core, outgoing HTTP and Npgsql. OTLP export is enabled when `OTEL_EXPORTER_OTLP_ENDPOINT` is supplied.
- Structured JSON logs include activity trace/span identifiers, allowing correlation with traces and Problem Details `traceId` values.
- `prometheus-net` exposes `/metrics`; nginx proxies the same route through the public web service.
- Railway edge tracing was enabled for API and web and both controlled redeployments completed successfully on 5 December 2026.
- The public activity catalogue uses a bounded 30-second output cache. Approval, removal, restoration and purge operations evict the catalogue tag after their database transaction commits.
- `.github/workflows/production-monitor.yml` checks health, OpenAPI and the public catalogue every 15 minutes. A failure opens one GitHub issue; recovery comments on and closes that issue.
- Railway native monitors were not configured because the current workspace has no observability dashboard and native monitors require a suitable Railway plan. The GitHub scheduled monitor is the repository-owned alerting fallback.

The current Railway edge trace header was observed after redeployment. Application and database spans require deployment of the new API image; they must not be presented as production evidence before the updated pipeline succeeds.

## Verification performed locally

| Check | Result |
| --- | --- |
| Release solution build | Passed with zero warnings and errors |
| Domain unit tests | 102/102 passed |
| Domain line coverage | 100% (threshold remains at least 70%) |
| API integration tests | 120 passed in the full run |
| Frontend unit/component tests | 12/12 passed |
| Playwright full-stack tests | 9/9 passed |
| Clean Docker Compose start | Healthy |
| Local `/health/ready` and `/metrics` | HTTP 200 |
| NPM production dependency audit | No vulnerabilities |
| .NET transitive dependency audit | No vulnerable packages reported |

The previously failing catalogue E2E assertion was updated to match the currently implemented activity showcase rather than the documented unused legacy locations component.

## Defence demonstration

1. Open the public application and `/health/ready` to establish that production is available.
2. Open the successful GitHub Actions run and show the dependency order: tests → containers → GHCR publication.
3. Open GHCR and show API/web SHA tags, then show that Railway automatically deployed the same Git commit after its checks passed.
4. Open `/metrics` and point to HTTP/process measurements.
5. Show a Railway trace and correlate its trace identifier with the structured API log.
6. Open the scheduled monitoring workflow and, if available, its alert/recovery issue history.
7. Show the catalogue cache integration test and mutation invalidation code.
