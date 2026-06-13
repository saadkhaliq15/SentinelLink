# PowerShell script to clear all key exchanges using MongoDB shell
# This requires MongoDB to be running in a container

$containerName = "info-sec-project-mongodb"

Write-Host "=== Clearing Key Exchanges from MongoDB ===" -ForegroundColor Cyan
Write-Host ""

# Check if container is running
$containerExists = docker ps -a --filter "name=$containerName" --format "{{.Names}}"
if (-not $containerExists) {
    Write-Host "[ERROR] Container '$containerName' not found!" -ForegroundColor Red
    Write-Host "Please make sure MongoDB container is running." -ForegroundColor Yellow
    exit 1
}

Write-Host "Deleting all key exchanges from database 'e2ee-messaging'..." -ForegroundColor Yellow

# Execute MongoDB command to delete all key exchanges
docker exec $containerName mongosh --eval "use('e2ee-messaging'); db.keyexchanges.deleteMany({})" --quiet

if ($LASTEXITCODE -eq 0) {
    Write-Host "[PASS] Key exchanges cleared successfully" -ForegroundColor Green
} else {
    Write-Host "[FAIL] Failed to clear key exchanges" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "=== Done ===" -ForegroundColor Cyan

