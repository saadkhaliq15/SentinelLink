# PowerShell script to test key exchange endpoints
# Make sure MongoDB and backend server are running before executing

$baseUrl = "http://localhost:3001"

# Sample RSA-2048 public key in PEM format (for user registration)
$samplePublicKey = "-----BEGIN PUBLIC KEY-----`nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAyOu8vKVUG4kj0qB5m3lR`n4Z7lX1mN4Z9xV8qK3L9M2N5P7Q8R1S3T6U9V2W4X5Y6Z7A8B9C0D1E2F3G4H5I6J`n7K8L9M0N1O2P3Q4R5S6T7U8V9W0X1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N7O8P`n9Q0R1S2T3U4V5W6X7Y8Z9A0B1C2D3E4F5G6H7I8J9K0L1M2N3O4P5Q6R7S8T9U0V`n1W2X3Y4Z5A6B7C8D9E0F1G2H3I4J5K6L7M8N9O0P1Q2R3S4T5U6V7W8X9Y0Z1A2B`n3C4D5E6F7G8H9I0J1K2L3M4N5O6P7Q8R9S0T1U2V3W4X5Y6Z7A8B9C0D1E2F3G4H`n5I6J7K8L9M0N1O2P3Q4R5S6T7U8V9W0X1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N`n7O8P9Q0R1S2T3U4V5W6X7Y8Z9A0B1C2D3E4F5G6H7I8J9K0L1M2N3O4P5Q6R7S8T`n9U0V1W2X3Y4Z5A6B7C8D9E0F1G2H3I4J5K6L7M8N9O0P1Q2R3S4T5U6V7W8X9Y0Z`nQwIDAQAB`n-----END PUBLIC KEY-----"

# Function to generate a sample ECDH public key (base64, 65 bytes for P-256 uncompressed)
function Generate-SampleECDHPublicKey {
    # ECDH P-256 public key is 65 bytes: 0x04 (uncompressed) + 32 bytes X + 32 bytes Y
    # Generate random bytes and encode as base64
    $bytes = New-Object byte[] 65
    $bytes[0] = 0x04  # Uncompressed point indicator
    $random = New-Object System.Random
    for ($i = 1; $i -lt 65; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    return [Convert]::ToBase64String($bytes)
}

# Function to generate a sample RSA signature (base64, 256 bytes for RSA-2048)
function Generate-SampleRSASignature {
    # RSA-2048 signature is 256 bytes, encode as base64
    $bytes = New-Object byte[] 256
    $random = New-Object System.Random
    for ($i = 0; $i -lt 256; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    return [Convert]::ToBase64String($bytes)
}

Write-Host "=== Testing Key Exchange Endpoints ===" -ForegroundColor Cyan
Write-Host "Backend URL: $baseUrl`n" -ForegroundColor Gray

$user1Token = $null
$user1Id = $null
$user2Token = $null
$user2Id = $null
$keyExchangeId = $null

Write-Host "=== Step 1: Register Two Test Users ===" -ForegroundColor Cyan

# Register or Login User 1
Write-Host "`nRegistering/Logging in User 1 (alice)..." -ForegroundColor Yellow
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

    $user1Token = $response.token
    $user1Id = $response.userId
    Write-Host "[PASS] User 1 registered: $($response.username) (ID: $user1Id)" -ForegroundColor Green
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 409) {
        # User already exists, try to login
        Write-Host "  User already exists, logging in..." -ForegroundColor Gray
        try {
            $body = @{
                username = "alice"
                password = "testpass123"
            } | ConvertTo-Json -Compress

            $response = Invoke-RestMethod -Uri "$baseUrl/auth/login" `
                -Method POST `
                -ContentType "application/json" `
                -Body $body `
                -ErrorAction Stop

            $user1Token = $response.token
            $user1Id = $response.userId
            Write-Host "[PASS] User 1 logged in: $($response.username) (ID: $user1Id)" -ForegroundColor Green
        } catch {
            Write-Host "[FAIL] Failed to login User 1: $($_.Exception.Message)" -ForegroundColor Red
            exit 1
        }
    } else {
        Write-Host "[FAIL] Failed to register User 1: $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
}

# Register or Login User 2
Write-Host "`nRegistering/Logging in User 2 (bob)..." -ForegroundColor Yellow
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

    $user2Token = $response.token
    $user2Id = $response.userId
    Write-Host "[PASS] User 2 registered: $($response.username) (ID: $user2Id)" -ForegroundColor Green
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 409) {
        # User already exists, try to login
        Write-Host "  User already exists, logging in..." -ForegroundColor Gray
        try {
            $body = @{
                username = "bob"
                password = "testpass123"
            } | ConvertTo-Json -Compress

            $response = Invoke-RestMethod -Uri "$baseUrl/auth/login" `
                -Method POST `
                -ContentType "application/json" `
                -Body $body `
                -ErrorAction Stop

            $user2Token = $response.token
            $user2Id = $response.userId
            Write-Host "[PASS] User 2 logged in: $($response.username) (ID: $user2Id)" -ForegroundColor Green
        } catch {
            Write-Host "[FAIL] Failed to login User 2: $($_.Exception.Message)" -ForegroundColor Red
            exit 1
        }
    } else {
        Write-Host "[FAIL] Failed to register User 2: $($_.Exception.Message)" -ForegroundColor Red
        exit 1
    }
}

Write-Host "`n=== Step 2: Initiate Key Exchange (User 1 -> User 2) ===" -ForegroundColor Cyan

# Test 1: Initiate key exchange
Write-Host "`nTest 1: Initiate key exchange" -ForegroundColor Yellow
try {
    $initiatorPublicKey = Generate-SampleECDHPublicKey
    $initiatorSignature = Generate-SampleRSASignature

    $body = @{
        responderId = $user2Id
        initiatorPublicKey = $initiatorPublicKey
        initiatorSignature = $initiatorSignature
    } | ConvertTo-Json -Compress

    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/key-exchange/initiate" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    $keyExchangeId = $response.id
    Write-Host "[PASS] Key exchange initiated successfully" -ForegroundColor Green
    Write-Host "  Key Exchange ID: $keyExchangeId" -ForegroundColor Gray
    Write-Host "  Status: $($response.status)" -ForegroundColor Gray
    Write-Host "  Initiator: $($response.initiatorId)" -ForegroundColor Gray
    Write-Host "  Responder: $($response.responderId)" -ForegroundColor Gray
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
    exit 1
}

# Test 2: Get key exchange status
Write-Host "`nTest 2: Get key exchange status" -ForegroundColor Yellow
try {
    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/key-exchange/$keyExchangeId" `
        -Method GET `
        -Headers $headers `
        -ErrorAction Stop

    Write-Host "[PASS] Key exchange retrieved successfully" -ForegroundColor Green
    Write-Host "  Status: $($response.status)" -ForegroundColor Gray
    Write-Host "  Has initiator public key: $($response.initiatorPublicKey.Length -gt 0)" -ForegroundColor Gray
} catch {
    Write-Host "[FAIL] Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== Step 3: Respond to Key Exchange (User 2 -> User 1) ===" -ForegroundColor Cyan

# Test 3: Respond to key exchange
Write-Host "`nTest 3: Respond to key exchange" -ForegroundColor Yellow
try {
    $responderPublicKey = Generate-SampleECDHPublicKey
    $responderSignature = Generate-SampleRSASignature

    $body = @{
        keyExchangeId = $keyExchangeId
        responderPublicKey = $responderPublicKey
        responderSignature = $responderSignature
    } | ConvertTo-Json -Compress

    $headers = @{
        "Authorization" = "Bearer $user2Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/key-exchange/respond" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[PASS] Key exchange responded successfully" -ForegroundColor Green
    Write-Host "  Status: $($response.status)" -ForegroundColor Gray
    Write-Host "  Has responder public key: $($response.responderPublicKey.Length -gt 0)" -ForegroundColor Gray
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
    exit 1
}

Write-Host "`n=== Step 4: Confirm Key Exchange (User 1) ===" -ForegroundColor Cyan

# Test 4: Confirm key exchange
Write-Host "`nTest 4: Confirm key exchange" -ForegroundColor Yellow
try {
    # Generate a sample key confirmation message (encrypted, base64)
    $confirmationBytes = New-Object byte[] 32
    $random = New-Object System.Random
    for ($i = 0; $i -lt 32; $i++) {
        $confirmationBytes[$i] = $random.Next(0, 256)
    }
    $keyConfirmation = [Convert]::ToBase64String($confirmationBytes)

    $body = @{
        keyExchangeId = $keyExchangeId
        keyConfirmation = $keyConfirmation
    } | ConvertTo-Json -Compress

    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/key-exchange/confirm" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[PASS] Key exchange confirmed successfully" -ForegroundColor Green
    Write-Host "  Status: $($response.status)" -ForegroundColor Gray
    Write-Host "  Key Confirmation: $($response.keyConfirmation)" -ForegroundColor Gray
    Write-Host "  Completed At: $($response.completedAt)" -ForegroundColor Gray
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
    exit 1
}

Write-Host "`n=== Step 5: Error Cases ===" -ForegroundColor Cyan

# Test 5: Initiate with invalid responder ID
Write-Host "`nTest 5: Initiate with invalid responder ID (should fail)" -ForegroundColor Yellow
try {
    $initiatorPublicKey = Generate-SampleECDHPublicKey
    $initiatorSignature = Generate-SampleRSASignature

    $body = @{
        responderId = "507f1f77bcf86cd799439011"
        initiatorPublicKey = $initiatorPublicKey
        initiatorSignature = $initiatorSignature
    } | ConvertTo-Json -Compress

    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/key-exchange/initiate" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 404) {
        Write-Host "[PASS] Expected error (404 Not Found): Responder user not found" -ForegroundColor Green
    } elseif ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected error (400 Bad Request)" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

# Test 6: Respond to non-existent key exchange
Write-Host "`nTest 6: Respond to non-existent key exchange (should fail)" -ForegroundColor Yellow
try {
    $responderPublicKey = Generate-SampleECDHPublicKey
    $responderSignature = Generate-SampleRSASignature

    $body = @{
        keyExchangeId = "507f1f77bcf86cd799439011"
        responderPublicKey = $responderPublicKey
        responderSignature = $responderSignature
    } | ConvertTo-Json -Compress

    $headers = @{
        "Authorization" = "Bearer $user2Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/key-exchange/respond" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 404) {
        Write-Host "[PASS] Expected error (404 Not Found): Key exchange not found" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

# Test 7: Unauthorized access (wrong user trying to respond)
Write-Host "`nTest 7: Unauthorized access (User 1 trying to respond to their own exchange)" -ForegroundColor Yellow
try {
    $responderPublicKey = Generate-SampleECDHPublicKey
    $responderSignature = Generate-SampleRSASignature

    $body = @{
        keyExchangeId = $keyExchangeId
        responderPublicKey = $responderPublicKey
        responderSignature = $responderSignature
    } | ConvertTo-Json -Compress

    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/key-exchange/respond" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 401 -or $_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected error: Unauthorized or bad request" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

Write-Host "`n=== Testing Complete ===" -ForegroundColor Cyan
Write-Host "`nNote: Use MongoDB MCP tools to verify KeyExchange collection structure and data" -ForegroundColor Gray
Write-Host "  - Check keyexchange collection exists" -ForegroundColor Gray
Write-Host "  - Verify key exchange document structure" -ForegroundColor Gray
Write-Host "  - Check indexes are created" -ForegroundColor Gray

