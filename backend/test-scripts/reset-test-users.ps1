# PowerShell script to reset test users (alice and bob)
# This deletes and recreates them to ensure key pairs match

$baseUrl = "http://localhost:3001"

Write-Host "=== Resetting Test Users (alice and bob) ===" -ForegroundColor Cyan
Write-Host "This will delete alice and bob from the database and recreate them." -ForegroundColor Yellow
Write-Host ""

# Sample RSA-2048 public key in PEM format (for user registration)
$samplePublicKey = "-----BEGIN PUBLIC KEY-----`nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAyOu8vKVUG4kj0qB5m3lR`n4Z7lX1mN4Z9xV8qK3L9M2N5P7Q8R1S3T6U9V2W4X5Y6Z7A8B9C0D1E2F3G4H5I6J`n7K8L9M0N1O2P3Q4R5S6T7U8V9W0X1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N7O8P`n9Q0R1S2T3U4V5W6X7Y8Z9A0B1C2D3E4F5G6H7I8J9K0L1M2N3O4P5Q6R7S8T9U0V`n1W2X3Y4Z5A6B7C8D9E0F1G2H3I4J5K6L7M8N9O0P1Q2R3S4T5U6V7W8X9Y0Z1A2B`n3C4D5E6F7G8H9I0J1K2L3M4N5O6P7Q8R9S0T1U2V3W4X5Y6Z7A8B9C0D1E2F3G4H`n5I6J7K8L9M0N1O2P3Q4R5S6T7U8V9W0X1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N`n7O8P9Q0R1S2T3U4V5W6X7Y8Z9A0B1C2D3E4F5G6H7I8J9K0L1M2N3O4P5Q6R7S8T`n9U0V1W2X3Y4Z5A6B7C8D9E0F1G2H3I4J5K6L7M8N9O0P1Q2R3S4T5U6V7W8X9Y0Z`nQwIDAQAB`n-----END PUBLIC KEY-----"

Write-Host "Step 1: Deleting alice and bob from database..." -ForegroundColor Yellow
try {
    # Delete users using MongoDB - use file-based approach to avoid quote issues
    $deleteScript = @"
use e2ee-messaging
db.users.deleteMany({username: {`$in: ['alice', 'bob']}})
print('Deleted alice and bob')
"@
    
    $tempScript = [System.IO.Path]::GetTempFileName() + ".js"
    $deleteScript | Out-File -FilePath $tempScript -Encoding UTF8
    
    $output = Get-Content $tempScript | docker exec -i info-sec-project-mongodb mongosh --quiet
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[PASS] Users deleted" -ForegroundColor Green
    } else {
        throw "mongosh command failed with exit code $LASTEXITCODE"
    }
    
    if (Test-Path $tempScript) {
        Remove-Item $tempScript -Force
    }
} catch {
    Write-Host "[WARN] Could not delete users via docker: $($_.Exception.Message)" -ForegroundColor Yellow
    Write-Host "  Run: docker exec -it info-sec-project-mongodb mongosh" -ForegroundColor Gray
    Write-Host "  Then: use e2ee-messaging" -ForegroundColor Gray
    Write-Host "  Then: db.users.deleteMany({username: {`$in: ['alice', 'bob']}})" -ForegroundColor Gray
}

Write-Host "`nStep 2: Also cleaning key exchanges and messages..." -ForegroundColor Yellow
try {
    $cleanScript = @"
use e2ee-messaging
db.keyexchanges.deleteMany({})
db.messages.deleteMany({})
print('Cleaned keyexchanges and messages')
"@
    
    $tempScript = [System.IO.Path]::GetTempFileName() + ".js"
    $cleanScript | Out-File -FilePath $tempScript -Encoding UTF8
    
    $output = Get-Content $tempScript | docker exec -i info-sec-project-mongodb mongosh --quiet
    if ($LASTEXITCODE -eq 0) {
        Write-Host "[PASS] Key exchanges and messages cleaned" -ForegroundColor Green
    } else {
        throw "mongosh command failed with exit code $LASTEXITCODE"
    }
    
    if (Test-Path $tempScript) {
        Remove-Item $tempScript -Force
    }
} catch {
    Write-Host "[WARN] Could not clean collections: $($_.Exception.Message)" -ForegroundColor Yellow
}

Write-Host "`nStep 3: Recreating alice and bob..." -ForegroundColor Yellow

# Register alice
Write-Host "`nRegistering alice..." -ForegroundColor Yellow
try {
    $body = @{
        username = "alice"
        password = "testpass123"
        publicKey = $samplePublicKey
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[PASS] alice registered (ID: $($response.userId))" -ForegroundColor Green
} catch {
    Write-Host "[FAIL] Failed to register alice: $($_.Exception.Message)" -ForegroundColor Red
}

# Register bob
Write-Host "`nRegistering bob..." -ForegroundColor Yellow
try {
    $body = @{
        username = "bob"
        password = "testpass123"
        publicKey = $samplePublicKey
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[PASS] bob registered (ID: $($response.userId))" -ForegroundColor Green
} catch {
    Write-Host "[FAIL] Failed to register bob: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== Reset Complete ===" -ForegroundColor Cyan
Write-Host "Note: When you log in through the frontend, new keys will be generated" -ForegroundColor Gray
Write-Host "and the public keys will be updated on the server automatically." -ForegroundColor Gray

