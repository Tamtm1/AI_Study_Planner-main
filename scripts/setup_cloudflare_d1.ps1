# Read-only verification of the existing remote D1 identity.
# This script never creates a database or applies migrations.

param(
    [string]$AccountId = $env:CLOUDFLARE_ACCOUNT_ID,
    [string]$ApiToken = $env:CLOUDFLARE_API_TOKEN
)

if ([string]::IsNullOrWhiteSpace($AccountId) -or $AccountId -notmatch '^[a-fA-F0-9]{32}$') {
    Write-Error "Set CLOUDFLARE_ACCOUNT_ID to the 32-character account ID from Cloudflare."
    exit 1
}

if ([string]::IsNullOrWhiteSpace($ApiToken)) {
    Write-Error "Set CLOUDFLARE_API_TOKEN in the environment before running this script."
    exit 1
}

$repositoryRoot = Split-Path -Parent $PSScriptRoot
$configPaths = @(
    (Join-Path $repositoryRoot "wrangler.toml"),
    (Join-Path $repositoryRoot "cloudflare/d1-adapter/wrangler.toml")
)
$configuredDatabases = @()

foreach ($configPath in $configPaths) {
    if (-not (Test-Path $configPath)) {
        Write-Error "Missing Wrangler config: $configPath"
        exit 1
    }

    $configText = Get-Content -Raw $configPath
    $nameMatch = [regex]::Match($configText, '(?m)^\s*database_name\s*=\s*"([^"]+)"')
    $idMatch = [regex]::Match($configText, '(?m)^\s*database_id\s*=\s*"([^"]+)"')
    if (-not $nameMatch.Success -or -not $idMatch.Success) {
        Write-Error "Could not read D1 name and ID from $configPath"
        exit 1
    }

    $configuredDatabases += [pscustomobject]@{
        Path = $configPath
        Name = $nameMatch.Groups[1].Value
        Id = $idMatch.Groups[1].Value
    }
}

$expected = $configuredDatabases[0]
$configMismatch = @($configuredDatabases | Where-Object {
    $_.Name -ne $expected.Name -or $_.Id -ne $expected.Id
})
if ($configMismatch.Count -gt 0) {
    Write-Error "The Wrangler configs disagree about the D1 name or ID. Resolve that mismatch before remote work."
    exit 1
}

$headers = @{
    Authorization = "Bearer $ApiToken"
    "Content-Type" = "application/json"
}

try {
    Write-Host "Verifying Cloudflare token..."
    $tokenCheck = Invoke-RestMethod -Uri "https://api.cloudflare.com/client/v4/user/tokens/verify" -Headers $headers
    if (-not $tokenCheck.success) {
        Write-Error "Cloudflare rejected the API token."
        exit 1
    }

    Write-Host "Looking up configured D1 database '$($expected.Name)'..."
    $databaseList = Invoke-RestMethod -Uri "https://api.cloudflare.com/client/v4/accounts/$AccountId/d1/database?per_page=100" -Headers $headers
    $databaseMatches = @($databaseList.result | Where-Object { $_.name -eq $expected.Name })
    if ($databaseMatches.Count -ne 1) {
        Write-Error "Expected exactly one D1 database named '$($expected.Name)' in this account; found $($databaseMatches.Count). No remote changes were made."
        exit 1
    }

    if ($databaseMatches[0].uuid -ne $expected.Id) {
        Write-Error "The remote database ID for '$($expected.Name)' does not match the Wrangler ID. No remote changes were made."
        exit 1
    }

    Write-Host "Remote D1 name and ID match both Wrangler configs."
    Write-Host "This script is read-only. Back up and inspect the remote schema before applying migrations."
} catch {
    Write-Error "Cloudflare D1 verification failed: $($_.Exception.Message)"
    exit 1
}
