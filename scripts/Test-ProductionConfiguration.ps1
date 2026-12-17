param(
    [string]$EnvironmentFile = 'deploy/production.env.example'
)

$ErrorActionPreference = 'Stop'
$configurationJson = docker compose --env-file $EnvironmentFile -f compose.production.yaml config --format json
if ($LASTEXITCODE -ne 0) { throw 'Production Compose configuration is invalid.' }
$configuration = $configurationJson | ConvertFrom-Json

if ($configuration.services.postgres.ports) { throw 'Production PostgreSQL must not publish host ports.' }
if ($configuration.services.api.ports) { throw 'Production API must not publish host ports.' }
if ($configuration.services.api.environment.Authentication__AllowInsecureCookies -ne 'false') { throw 'Production cookies must require HTTPS.' }
$connection = $configuration.services.api.environment.ConnectionStrings__Database
$prefix = $configuration.services.bootstrap.environment.DatabaseRoles__Prefix
if ($connection -notmatch "Username=$([regex]::Escape($prefix))_app(?:;|$)") {
    throw 'Production API must use the restricted PostgreSQL application login.'
}
if (-not $configuration.services.proxy.ports) { throw 'Production TLS proxy must publish ports.' }
foreach ($serviceName in @('postgres', 'api', 'web', 'proxy')) {
    $service = $configuration.services.$serviceName
    if ($service.restart -ne 'unless-stopped') { throw "$serviceName must use restart: unless-stopped." }
    if (-not $service.healthcheck) { throw "$serviceName must define a healthcheck." }
    if (-not $service.cpus -or -not $service.mem_limit) { throw "$serviceName must define CPU and memory limits." }
}
foreach ($serviceName in @('bootstrap', 'migrate', 'grant-access')) {
    $service = $configuration.services.$serviceName
    if (-not $service.cpus -or -not $service.mem_limit) { throw "$serviceName must define CPU and memory limits." }
}

Write-Host 'Production Compose policy checks passed.'
