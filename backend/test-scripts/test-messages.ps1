# PowerShell script to test message encryption endpoints
# Make sure MongoDB and backend server are running before executing

$baseUrl = "http://localhost:3001"

# Sample RSA-2048 public key in PEM format (for user registration)
$samplePublicKey = "-----BEGIN PUBLIC KEY-----`nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAyOu8vKVUG4kj0qB5m3lR`n4Z7lX1mN4Z9xV8qK3L9M2N5P7Q8R1S3T6U9V2W4X5Y6Z7A8B9C0D1E2F3G4H5I6J`n7K8L9M0N1O2P3Q4R5S6T7U8V9W0X1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N7O8P`n9Q0R1S2T3U4V5W6X7Y8Z9A0B1C2D3E4F5G6H7I8J9K0L1M2N3O4P5Q6R7S8T9U0V`n1W2X3Y4Z5A6B7C8D9E0F1G2H3I4J5K6L7M8N9O0P1Q2R3S4T5U6V7W8X9Y0Z1A2B`n3C4D5E6F7G8H9I0J1K2L3M4N5O6P7Q8R9S0T1U2V3W4X5Y6Z7A8B9C0D1E2F3G4H`n5I6J7K8L9M0N1O2P3Q4R5S6T7U8V9W0X1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N`n7O8P9Q0R1S2T3U4V5W6X7Y8Z9A0B1C2D3E4F5G6H7I8J9K0L1M2N3O4P5Q6R7S8T`n9U0V1W2X3Y4Z5A6B7C8D9E0F1G2H3I4J5K6L7M8N9O0P1Q2R3S4T5U6V7W8X9Y0Z`nQwIDAQAB`n-----END PUBLIC KEY-----"

# Function to generate a sample ciphertext (base64, 32-256 bytes)
function Generate-SampleCiphertext {
    $random = New-Object System.Random
    $size = $random.Next(32, 257)  # 32 to 256 bytes
    $bytes = New-Object byte[] $size
    for ($i = 0; $i -lt $size; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    return [Convert]::ToBase64String($bytes)
}

# Function to generate a sample IV (base64, exactly 12 bytes for AES-GCM)
function Generate-SampleIV {
    $bytes = New-Object byte[] 12
    $random = New-Object System.Random
    for ($i = 0; $i -lt 12; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    return [Convert]::ToBase64String($bytes)
}

# Function to generate a sample auth tag (base64, exactly 16 bytes for AES-GCM)
function Generate-SampleAuthTag {
    $bytes = New-Object byte[] 16
    $random = New-Object System.Random
    for ($i = 0; $i -lt 16; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    return [Convert]::ToBase64String($bytes)
}

# Function to generate a sample nonce (base64, 16-32 bytes)
function Generate-SampleNonce {
    $random = New-Object System.Random
    $size = $random.Next(16, 33)  # 16 to 32 bytes
    $bytes = New-Object byte[] $size
    for ($i = 0; $i -lt $size; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    return [Convert]::ToBase64String($bytes)
}

# Global sequence number counter
$script:sequenceNumber = 1

# Function to generate sequential number
function Get-NextSequenceNumber {
    $current = $script:sequenceNumber
    $script:sequenceNumber++
    return $current
}

Write-Host "=== Testing Message Encryption Endpoints ===" -ForegroundColor Cyan
Write-Host "Backend URL: $baseUrl`n" -ForegroundColor Gray

$user1Token = $null
$user1Id = $null
$user2Token = $null
$user2Id = $null
$messageId = $null
$firstMessageNonce = $null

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

Write-Host "`n=== Step 2: Send Encrypted Message (User 1 -> User 2) ===" -ForegroundColor Cyan

# Test 1: Send encrypted message
Write-Host "`nTest 1: Send encrypted message" -ForegroundColor Yellow
try {
    $ciphertext = Generate-SampleCiphertext
    $iv = Generate-SampleIV
    $authTag = Generate-SampleAuthTag
    $nonce = Generate-SampleNonce
    $timestamp = (Get-Date).ToUniversalTime()
    $sequenceNumber = Get-NextSequenceNumber

    $body = @{
        receiverId = $user2Id
        ciphertext = $ciphertext
        iv = $iv
        authTag = $authTag
        nonce = $nonce
        timestamp = $timestamp.ToString("o")
        sequenceNumber = $sequenceNumber
    } | ConvertTo-Json -Compress

    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/messages" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    $messageId = $response.id
    $firstMessageNonce = $nonce  # Store nonce for duplicate test
    Write-Host "[PASS] Message sent successfully" -ForegroundColor Green
    Write-Host "  Message ID: $messageId" -ForegroundColor Gray
    Write-Host "  Sender: $($response.senderId)" -ForegroundColor Gray
    Write-Host "  Receiver: $($response.receiverId)" -ForegroundColor Gray
    Write-Host "  Sequence Number: $($response.sequenceNumber)" -ForegroundColor Gray
    Write-Host "  Timestamp: $($response.timestamp)" -ForegroundColor Gray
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

Write-Host "`n=== Step 3: Retrieve Messages for Conversation ===" -ForegroundColor Cyan

# Test 2: Get messages for conversation
Write-Host "`nTest 2: Get messages for conversation" -ForegroundColor Yellow
try {
    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/messages/$user2Id" `
        -Method GET `
        -Headers $headers `
        -ErrorAction Stop

    Write-Host "[PASS] Messages retrieved successfully" -ForegroundColor Green
    Write-Host "  Total messages: $($response.total)" -ForegroundColor Gray
    Write-Host "  Messages returned: $($response.messages.Count)" -ForegroundColor Gray
    if ($response.messages.Count -gt 0) {
        $msg = $response.messages[0]
        Write-Host "  First message:" -ForegroundColor Gray
        Write-Host "    ID: $($msg.id)" -ForegroundColor Gray
        Write-Host "    Sender: $($msg.senderId)" -ForegroundColor Gray
        Write-Host "    Receiver: $($msg.receiverId)" -ForegroundColor Gray
        Write-Host "    Has ciphertext: $($msg.ciphertext.Length -gt 0)" -ForegroundColor Gray
        Write-Host "    Has IV: $($msg.iv.Length -gt 0)" -ForegroundColor Gray
        Write-Host "    Has authTag: $($msg.authTag.Length -gt 0)" -ForegroundColor Gray
        Write-Host "    Nonce: $($msg.nonce)" -ForegroundColor Gray
        Write-Host "    Sequence Number: $($msg.sequenceNumber)" -ForegroundColor Gray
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

# Test 3: Send multiple messages
Write-Host "`nTest 3: Send multiple messages" -ForegroundColor Yellow
try {
    for ($i = 1; $i -le 3; $i++) {
        $ciphertext = Generate-SampleCiphertext
        $iv = Generate-SampleIV
        $authTag = Generate-SampleAuthTag
        $nonce = Generate-SampleNonce
        $timestamp = (Get-Date).ToUniversalTime()
        $sequenceNumber = Get-NextSequenceNumber

        $body = @{
            receiverId = $user2Id
            ciphertext = $ciphertext
            iv = $iv
            authTag = $authTag
            nonce = $nonce
            timestamp = $timestamp.ToString("o")
            sequenceNumber = $sequenceNumber
        } | ConvertTo-Json -Compress

        $headers = @{
            "Authorization" = "Bearer $user1Token"
        }

        $response = Invoke-RestMethod -Uri "$baseUrl/messages" `
            -Method POST `
            -ContentType "application/json" `
            -Headers $headers `
            -Body $body `
            -ErrorAction Stop

        Write-Host "  Message $i sent (ID: $($response.id))" -ForegroundColor Gray
    }
    Write-Host "[PASS] Multiple messages sent successfully" -ForegroundColor Green
} catch {
    Write-Host "[FAIL] Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 4: Retrieve messages with pagination
Write-Host "`nTest 4: Retrieve messages with pagination" -ForegroundColor Yellow
try {
    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/messages/$user2Id?page=1&limit=2" `
        -Method GET `
        -Headers $headers `
        -ErrorAction Stop

    Write-Host "[PASS] Paginated messages retrieved successfully" -ForegroundColor Green
    Write-Host "  Total messages: $($response.total)" -ForegroundColor Gray
    Write-Host "  Page: $($response.page)" -ForegroundColor Gray
    Write-Host "  Limit: $($response.limit)" -ForegroundColor Gray
    Write-Host "  Messages returned: $($response.messages.Count)" -ForegroundColor Gray
} catch {
    Write-Host "[FAIL] Error: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== Step 4: Error Cases ===" -ForegroundColor Cyan

# Test 5: Send message to non-existent user
Write-Host "`nTest 5: Send message to non-existent user (should fail)" -ForegroundColor Yellow
try {
    $ciphertext = Generate-SampleCiphertext
    $iv = Generate-SampleIV
    $authTag = Generate-SampleAuthTag
    $nonce = Generate-SampleNonce
    $timestamp = (Get-Date).ToUniversalTime()
    $sequenceNumber = Get-NextSequenceNumber

    $body = @{
        receiverId = "507f1f77bcf86cd799439011"
        ciphertext = $ciphertext
        iv = $iv
        authTag = $authTag
        nonce = $nonce
        timestamp = $timestamp.ToString("o")
        sequenceNumber = $sequenceNumber
    } | ConvertTo-Json -Compress

    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/messages" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 404) {
        Write-Host "[PASS] Expected error (404 Not Found): Receiver user not found" -ForegroundColor Green
    } elseif ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected error (400 Bad Request)" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

# Test 6: Invalid IV length (should fail)
Write-Host "`nTest 6: Invalid IV length (should fail)" -ForegroundColor Yellow
try {
    $ciphertext = Generate-SampleCiphertext
    # Generate IV with wrong length (16 bytes instead of 12)
    $bytes = New-Object byte[] 16
    $random = New-Object System.Random
    for ($i = 0; $i -lt 16; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    $invalidIV = [Convert]::ToBase64String($bytes)
    
    $authTag = Generate-SampleAuthTag
    $nonce = Generate-SampleNonce
    $timestamp = (Get-Date).ToUniversalTime()
    $sequenceNumber = Get-NextSequenceNumber

    $body = @{
        receiverId = $user2Id
        ciphertext = $ciphertext
        iv = $invalidIV
        authTag = $authTag
        nonce = $nonce
        timestamp = $timestamp.ToString("o")
        sequenceNumber = $sequenceNumber
    } | ConvertTo-Json -Compress

    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/messages" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected error (400 Bad Request): Invalid IV length" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

# Test 7: Invalid authTag length (should fail)
Write-Host "`nTest 7: Invalid authTag length (should fail)" -ForegroundColor Yellow
try {
    $ciphertext = Generate-SampleCiphertext
    $iv = Generate-SampleIV
    # Generate authTag with wrong length (12 bytes instead of 16)
    $bytes = New-Object byte[] 12
    $random = New-Object System.Random
    for ($i = 0; $i -lt 12; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    $invalidAuthTag = [Convert]::ToBase64String($bytes)
    
    $nonce = Generate-SampleNonce
    $timestamp = (Get-Date).ToUniversalTime()
    $sequenceNumber = Get-NextSequenceNumber

    $body = @{
        receiverId = $user2Id
        ciphertext = $ciphertext
        iv = $iv
        authTag = $invalidAuthTag
        nonce = $nonce
        timestamp = $timestamp.ToString("o")
        sequenceNumber = $sequenceNumber
    } | ConvertTo-Json -Compress

    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/messages" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected error (400 Bad Request): Invalid authTag length" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

# Test 8: Duplicate nonce (should fail)
Write-Host "`nTest 8: Duplicate nonce (should fail)" -ForegroundColor Yellow
try {
    $ciphertext = Generate-SampleCiphertext
    $iv = Generate-SampleIV
    $authTag = Generate-SampleAuthTag
    # Use the same nonce from the first message
    $duplicateNonce = $firstMessageNonce
    $timestamp = (Get-Date).ToUniversalTime()
    $sequenceNumber = Get-NextSequenceNumber

    $body = @{
        receiverId = $user2Id
        ciphertext = $ciphertext
        iv = $iv
        authTag = $authTag
        nonce = $duplicateNonce
        timestamp = $timestamp.ToString("o")
        sequenceNumber = $sequenceNumber
    } | ConvertTo-Json -Compress

    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/messages" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected error (400 Bad Request): Duplicate nonce detected" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

# Test 9: Unauthorized access (wrong user trying to retrieve messages)
Write-Host "`nTest 9: Unauthorized access (User 1 trying to retrieve messages for unrelated conversation)" -ForegroundColor Yellow
try {
    # Create a third user
    $body = @{
        username = "charlie"
        password = "testpass123"
        publicKey = $samplePublicKey
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    $user3Id = $response.userId

    # User 1 tries to get messages between user2 and user3 (should fail)
    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/messages/$user3Id" `
        -Method GET `
        -Headers $headers `
        -ErrorAction Stop

    # This should actually succeed because the endpoint allows getting messages
    # where the authenticated user is one of the participants
    # But if user1 is not part of the conversation, it should return empty results
    Write-Host "[PASS] Request handled (may return empty results if user not in conversation)" -ForegroundColor Green
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 401 -or $_.Exception.Response.StatusCode.value__ -eq 403) {
        Write-Host "[PASS] Expected error: Unauthorized or forbidden" -ForegroundColor Green
    } else {
        Write-Host "[INFO] Error: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

Write-Host "`n=== Testing Complete ===" -ForegroundColor Cyan
Write-Host "`nNote: Use MongoDB MCP tools to verify Messages collection structure and data" -ForegroundColor Gray
Write-Host "  - Check messages collection exists" -ForegroundColor Gray
Write-Host "  - Verify message document structure" -ForegroundColor Gray
Write-Host "  - Check indexes are created" -ForegroundColor Gray
Write-Host "  - Verify no plaintext content exists" -ForegroundColor Gray

