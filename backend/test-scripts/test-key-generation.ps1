# PowerShell script to test key generation and user endpoints
# Make sure MongoDB and backend server are running before executing
# This script tests registration with public keys and user management endpoints

$baseUrl = "http://localhost:3001"

# Sample RSA-2048 public key in PEM format (for testing)
# Note: This is a valid format RSA-2048 key structure
$samplePublicKey = "-----BEGIN PUBLIC KEY-----`nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAyOu8vKVUG4kj0qB5m3lR`n4Z7lX1mN4Z9xV8qK3L9M2N5P7Q8R1S3T6U9V2W4X5Y6Z7A8B9C0D1E2F3G4H5I6J`n7K8L9M0N1O2P3Q4R5S6T7U8V9W0X1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N7O8P`n9Q0R1S2T3U4V5W6X7Y8Z9A0B1C2D3E4F5G6H7I8J9K0L1M2N3O4P5Q6R7S8T9U0V`n1W2X3Y4Z5A6B7C8D9E0F1G2H3I4J5K6L7M8N9O0P1Q2R3S4T5U6V7W8X9Y0Z1A2B`n3C4D5E6F7G8H9I0J1K2L3M4N5O6P7Q8R9S0T1U2V3W4X5Y6Z7A8B9C0D1E2F3G4H`n5I6J7K8L9M0N1O2P3Q4R5S6T7U8V9W0X1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N`n7O8P9Q0R1S2T3U4V5W6X7Y8Z9A0B1C2D3E4F5G6H7I8J9K0L1M2N3O4P5Q6R7S8T`n9U0V1W2X3Y4Z5A6B7C8D9E0F1G2H3I4J5K6L7M8N9O0P1Q2R3S4T5U6V7W8X9Y0Z`nQwIDAQAB`n-----END PUBLIC KEY-----"

Write-Host "=== Testing Key Generation & User Endpoints ===" -ForegroundColor Cyan
Write-Host "Backend URL: $baseUrl`n" -ForegroundColor Gray

$testToken = $null
$testUserId = $null

Write-Host "=== Testing Registration with Public Key ===" -ForegroundColor Cyan

# Test 1: Valid registration with public key
Write-Host "`nTest 1: Valid registration with RSA-2048 public key" -ForegroundColor Yellow
try {
    $body = @{
        username = "keyuser1"
        password = "testpass123"
        publicKey = $samplePublicKey
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[PASS] Success! User registered with public key" -ForegroundColor Green
    Write-Host "  User ID: $($response.userId)" -ForegroundColor Gray
    Write-Host "  Username: $($response.username)" -ForegroundColor Gray
    $testToken = $response.token
    $testUserId = $response.userId
    Write-Host "  Token received: $($response.token.Substring(0, 50))..." -ForegroundColor Gray
} catch {
    Write-Host "[FAIL] Error: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            $reader.Close()
            Write-Host "  Response: $responseBody" -ForegroundColor Yellow
        } catch {}
    }
}

# Test 2: Registration without public key (should fail)
Write-Host "`nTest 2: Registration without public key (should fail)" -ForegroundColor Yellow
try {
    $body = @{
        username = "keyuser2"
        password = "testpass123"
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected error (400 Bad Request): Public key required" -ForegroundColor Green
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            $reader.Close()
            $errorObj = $responseBody | ConvertFrom-Json
            if ($errorObj.message) {
                $msg = if ($errorObj.message -is [array]) { $errorObj.message -join ', ' } else { $errorObj.message }
                Write-Host "  Message: $msg" -ForegroundColor Gray
            }
        } catch {}
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

# Test 3: Registration with invalid public key format
Write-Host "`nTest 3: Registration with invalid public key format (should fail)" -ForegroundColor Yellow
try {
    $body = @{
        username = "keyuser3"
        password = "testpass123"
        publicKey = "invalid-key-format"
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected validation error (400 Bad Request)" -ForegroundColor Green
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            $reader.Close()
            $errorObj = $responseBody | ConvertFrom-Json
            if ($errorObj.message) {
                $msg = if ($errorObj.message -is [array]) { $errorObj.message -join ', ' } else { $errorObj.message }
                Write-Host "  Message: $msg" -ForegroundColor Gray
            }
        } catch {}
    } else {
        Write-Host "[FAIL] Unexpected error code" -ForegroundColor Red
    }
}

# Test 4: Registration with empty public key (should fail)
Write-Host "`nTest 4: Registration with empty public key (should fail)" -ForegroundColor Yellow
try {
    $body = @{
        username = "keyuser4"
        password = "testpass123"
        publicKey = ""
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected validation error (400 Bad Request)" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code" -ForegroundColor Red
    }
}

Write-Host "`n=== Testing User Endpoints ===" -ForegroundColor Cyan

# Test 5: Get user by ID (authenticated)
Write-Host "`nTest 5: Get user by ID (authenticated)" -ForegroundColor Yellow
if ($testToken -and $testUserId) {
    try {
        $headers = @{
            "Authorization" = "Bearer $testToken"
        }

        $response = Invoke-RestMethod -Uri "$baseUrl/users/$testUserId" `
            -Method GET `
            -Headers $headers `
            -ErrorAction Stop

        Write-Host "[PASS] Success! User retrieved" -ForegroundColor Green
        Write-Host "  User ID: $($response.id)" -ForegroundColor Gray
        Write-Host "  Username: $($response.username)" -ForegroundColor Gray
        Write-Host "  Public Key present: $($response.publicKey.Length -gt 0)" -ForegroundColor Gray
        Write-Host "  Public Key (first 80 chars): $($response.publicKey.Substring(0, [Math]::Min(80, $response.publicKey.Length)))..." -ForegroundColor Gray
        Write-Host "  Created At: $($response.createdAt)" -ForegroundColor Gray
    } catch {
        Write-Host "[FAIL] Error: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            try {
                $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
                $responseBody = $reader.ReadToEnd()
                $reader.Close()
                Write-Host "  Response: $responseBody" -ForegroundColor Yellow
            } catch {}
        }
    }
} else {
    Write-Host "[SKIP] No token available (test 1 must pass first)" -ForegroundColor Yellow
}

# Test 6: Get user by ID (unauthenticated - should fail)
Write-Host "`nTest 6: Get user by ID without authentication (should fail)" -ForegroundColor Yellow
if ($testUserId) {
    try {
        $response = Invoke-RestMethod -Uri "$baseUrl/users/$testUserId" `
            -Method GET `
            -ErrorAction Stop

        Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
    } catch {
        if ($_.Exception.Response.StatusCode.value__ -eq 401) {
            Write-Host "[PASS] Expected error (401 Unauthorized): Authentication required" -ForegroundColor Green
        } else {
            Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
        }
    }
} else {
    Write-Host "[SKIP] No user ID available" -ForegroundColor Yellow
}

# Test 7: List users (authenticated)
Write-Host "`nTest 7: List all users (authenticated)" -ForegroundColor Yellow
if ($testToken) {
    try {
        $headers = @{
            "Authorization" = "Bearer $testToken"
        }

        $response = Invoke-RestMethod -Uri "$baseUrl/users" `
            -Method GET `
            -Headers $headers `
            -ErrorAction Stop

        Write-Host "[PASS] Success! Users retrieved" -ForegroundColor Green
        Write-Host "  Total users: $($response.total)" -ForegroundColor Gray
        if ($response.users.Count -gt 0) {
            Write-Host "  Sample user: $($response.users[0].username) (ID: $($response.users[0].id))" -ForegroundColor Gray
            Write-Host "  Sample user has public key: $($response.users[0].publicKey.Length -gt 0)" -ForegroundColor Gray
        }
    } catch {
        Write-Host "[FAIL] Error: $($_.Exception.Message)" -ForegroundColor Red
        if ($_.Exception.Response) {
            try {
                $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
                $responseBody = $reader.ReadToEnd()
                $reader.Close()
                Write-Host "  Response: $responseBody" -ForegroundColor Yellow
            } catch {}
        }
    }
} else {
    Write-Host "[SKIP] No token available" -ForegroundColor Yellow
}

# Test 8: List users (unauthenticated - should fail)
Write-Host "`nTest 8: List users without authentication (should fail)" -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$baseUrl/users" `
        -Method GET `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 401) {
        Write-Host "[PASS] Expected error (401 Unauthorized): Authentication required" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

# Test 9: Get non-existent user (should fail)
Write-Host "`nTest 9: Get non-existent user (should fail)" -ForegroundColor Yellow
if ($testToken) {
    try {
        $headers = @{
            "Authorization" = "Bearer $testToken"
        }

        $fakeId = "507f1f77bcf86cd799439011"
        $response = Invoke-RestMethod -Uri "$baseUrl/users/$fakeId" `
            -Method GET `
            -Headers $headers `
            -ErrorAction Stop

        Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
    } catch {
        if ($_.Exception.Response.StatusCode.value__ -eq 404) {
            Write-Host "[PASS] Expected error (404 Not Found): User not found" -ForegroundColor Green
        } else {
            Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
            try {
                $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
                $responseBody = $reader.ReadToEnd()
                $reader.Close()
                Write-Host "  Response: $responseBody" -ForegroundColor Yellow
            } catch {}
        }
    }
} else {
    Write-Host "[SKIP] No token available" -ForegroundColor Yellow
}

Write-Host "`n=== Testing Complete ===" -ForegroundColor Cyan
Write-Host "`nNote: Use MongoDB MCP tools to verify public keys are stored correctly in the database" -ForegroundColor Gray

