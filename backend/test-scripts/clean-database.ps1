# PowerShell script to clean database using mongosh
# This script connects to MongoDB and cleans the collections

Write-Host "=== Database Cleanup Script ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "This script will clean the e2ee-messaging database collections." -ForegroundColor Yellow
Write-Host "Collections to clean: users, keyexchanges, messages" -ForegroundColor Gray
Write-Host ""

# Check if docker-compose is available
$dockerComposeAvailable = Get-Command docker-compose -ErrorAction SilentlyContinue

if (-not $dockerComposeAvailable) {
    Write-Host "[ERROR] docker-compose not found. Please install Docker Compose." -ForegroundColor Red
    exit 1
}

# Try to find MongoDB container (exclude mongo-express)
Write-Host "Finding MongoDB container..." -ForegroundColor Yellow
$mongoContainer = "info-sec-project-mongodb"

# Verify container exists and is running
$containerExists = docker ps --filter "name=$mongoContainer" --format "{{.Names}}" | Select-Object -First 1

if (-not $containerExists) {
    Write-Host "[ERROR] MongoDB container '$mongoContainer' not found or not running." -ForegroundColor Red
    Write-Host "Please make sure MongoDB is running: docker-compose up -d" -ForegroundColor Yellow
    exit 1
}

Write-Host "Found MongoDB container: $mongoContainer" -ForegroundColor Green
Write-Host ""

# Confirm before proceeding
$confirmation = Read-Host "Do you want to delete ALL data from users, keyexchanges, and messages collections? (yes/no)"
if ($confirmation -ne "yes") {
    Write-Host "Cleanup cancelled." -ForegroundColor Yellow
    exit 0
}

Write-Host ""
Write-Host "Cleaning database..." -ForegroundColor Yellow

# Clean collections using mongosh
$cleanupScript = @"
use e2ee-messaging
print('Deleting users...')
db.users.deleteMany({})
print('Deleting keyexchanges...')
db.keyexchanges.deleteMany({})
print('Deleting messages...')
db.messages.deleteMany({})
print('Cleanup complete!')
print('Users count: ' + db.users.countDocuments({}))
print('KeyExchanges count: ' + db.keyexchanges.countDocuments({}))
print('Messages count: ' + db.messages.countDocuments({}))
"@

# Write script to temp file
$tempScript = [System.IO.Path]::GetTempFileName() + ".js"
$cleanupScript | Out-File -FilePath $tempScript -Encoding UTF8

try {
    # Execute mongosh with the script using docker-compose exec
    $output = Get-Content $tempScript | docker exec -i $mongoContainer mongosh --quiet
    if ($LASTEXITCODE -eq 0) {
        Write-Host $output
        Write-Host ""
        Write-Host "[SUCCESS] Database cleanup completed!" -ForegroundColor Green
    } else {
        throw "mongosh command failed with exit code $LASTEXITCODE"
    }
} catch {
    Write-Host "[ERROR] Failed to clean database: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "You may need to run the commands manually:" -ForegroundColor Yellow
    Write-Host "  docker exec -it $mongoContainer mongosh" -ForegroundColor White
    Write-Host "  use e2ee-messaging" -ForegroundColor White
    Write-Host "  db.users.deleteMany({})" -ForegroundColor White
    Write-Host "  db.keyexchanges.deleteMany({})" -ForegroundColor White
    Write-Host "  db.messages.deleteMany({})" -ForegroundColor White
    exit 1
} finally {
    # Clean up temp file
    if (Test-Path $tempScript) {
        Remove-Item $tempScript -Force
    }
}

