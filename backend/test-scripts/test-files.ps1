<# 
 PowerShell script to test encrypted file sharing endpoints
 Make sure MongoDB and backend server are running before executing
#>

$baseUrl = "http://localhost:3001"

# Sample RSA-2048 public key in PEM format (for user registration)
$samplePublicKey = "-----BEGIN PUBLIC KEY-----`nMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAyOu8vKVUG4kj0qB5m3lR`n4Z7lX1mN4Z9xV8qK3L9M2N5P7Q8R1S3T6U9V2W4X5Y6Z7A8B9C0D1E2F3G4H5I6J`n7K8L9M0N1O2P3Q4R5S6T7U8V9W0X1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N7O8P`n9Q0R1S2T3U4V5W6X7Y8Z9A0B1C2D3E4F5G6H7I8J9K0L1M2N3O4P5Q6R7S8T9U0V`n1W2X3Y4Z5A6B7C8D9E0F1G2H3I4J5K6L7M8N9O0P1Q2R3S4T5U6V7W8X9Y0Z1A2B`n3C4D5E6F7G8H9I0J1K2L3M4N5O6P7Q8R9S0T1U2V3W4X5Y6Z7A8B9C0D1E2F3G4H`n5I6J7K8L9M0N1O2P3Q4R5S6T7U8V9W0X1Y2Z3A4B5C6D7E8F9G0H1I2J3K4L5M6N`n7O8P9Q0R1S2T3U4V5W6X7Y8Z9A0B1C2D3E4F5G6H7I8J9K0L1M2N3O4P5Q6R7S8T`n9U0V1W2X3Y4Z5A6B7C8D9E0F1G2H3I4J5K6L7M8N9O0P1Q2R3S4T5U6V7W8X9Y0Z`nQwIDAQAB`n-----END PUBLIC KEY-----"

function Generate-SampleFileCiphertext {
    <#
      Generate random base64 ciphertext simulating encrypted file data (1KB-100KB)
    #>
    $random = New-Object System.Random
    $size = $random.Next(1024, 1024 * 100) # 1KB to ~100KB
    $bytes = New-Object byte[] $size
    for ($i = 0; $i -lt $size; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    return [Convert]::ToBase64String($bytes), $size
}

function Generate-SampleIV {
    $bytes = New-Object byte[] 12
    $random = New-Object System.Random
    for ($i = 0; $i -lt 12; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    return [Convert]::ToBase64String($bytes)
}

function Generate-SampleAuthTag {
    $bytes = New-Object byte[] 16
    $random = New-Object System.Random
    for ($i = 0; $i -lt 16; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    return [Convert]::ToBase64String($bytes)
}

function Generate-SampleNonce {
    $random = New-Object System.Random
    $size = $random.Next(16, 33)  # 16 to 32 bytes
    $bytes = New-Object byte[] $size
    for ($i = 0; $i -lt $size; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    return [Convert]::ToBase64String($bytes)
}

function Generate-SampleFilename {
    $names = @("document", "photo", "report", "notes", "archive")
    $exts = @(".txt", ".pdf", ".png", ".jpg", ".zip")
    $random = New-Object System.Random
    $name = $names[$random.Next(0, $names.Count)]
    $ext = $exts[$random.Next(0, $exts.Count)]
    $suffix = $random.Next(1, 1000)
    return "$name-$suffix$ext"
}

function Generate-SampleMimeType {
    $types = @(
        "text/plain",
        "application/pdf",
        "image/png",
        "image/jpeg",
        "application/zip"
    )
    $random = New-Object System.Random
    return $types[$random.Next(0, $types.Count)]
}

$script:sequenceNumber = 1
function Get-NextSequenceNumber {
    $current = $script:sequenceNumber
    $script:sequenceNumber++
    return $current
}

Write-Host "=== Testing File Sharing Endpoints ===" -ForegroundColor Cyan
Write-Host "Backend URL: $baseUrl`n" -ForegroundColor Gray

$user1Token = $null
$user1Id = $null
$user2Token = $null
$user2Id = $null
$uploadedFileId = $null
$firstFileNonce = $null

Write-Host "=== Step 1: Register Two Test Users ===" -ForegroundColor Cyan

# Register/Login alice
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

# Register/Login bob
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

Write-Host "`n=== Step 2: Upload Encrypted File (User 1 -> User 2) ===" -ForegroundColor Cyan

Write-Host "`nTest 1: Upload encrypted file" -ForegroundColor Yellow
try {
    $cipherResult = Generate-SampleFileCiphertext
    $ciphertext = $cipherResult[0]
    $cipherSize = $cipherResult[1]
    $iv = Generate-SampleIV
    $authTag = Generate-SampleAuthTag
    $nonce = Generate-SampleNonce
    $timestamp = (Get-Date).ToUniversalTime()
    $sequenceNumber = Get-NextSequenceNumber
    $filename = Generate-SampleFilename
    $mimeType = Generate-SampleMimeType

    $body = @{
        recipientId = $user2Id
        filename = $filename
        mimeType = $mimeType
        fileSize = $cipherSize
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

    $response = Invoke-RestMethod -Uri "$baseUrl/files" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    $uploadedFileId = $response.id
    $firstFileNonce = $nonce

    Write-Host "[PASS] File uploaded successfully" -ForegroundColor Green
    Write-Host "  File ID: $uploadedFileId" -ForegroundColor Gray
    Write-Host "  Filename: $($response.filename)" -ForegroundColor Gray
    Write-Host "  MimeType: $($response.mimeType)" -ForegroundColor Gray
    Write-Host "  FileSize: $($response.fileSize) bytes" -ForegroundColor Gray
} catch {
    Write-Host "[FAIL] Error uploading file: $($_.Exception.Message)" -ForegroundColor Red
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

Write-Host "`n=== Step 3: Retrieve Files for Conversation ===" -ForegroundColor Cyan

Write-Host "`nTest 2: Get files for conversation" -ForegroundColor Yellow
try {
    $headers = @{
        "Authorization" = "Bearer $user1Token"
    }

    $response = Invoke-RestMethod -Uri "$baseUrl/files/$user2Id" `
        -Method GET `
        -Headers $headers `
        -ErrorAction Stop

    Write-Host "[PASS] Files retrieved successfully" -ForegroundColor Green
    Write-Host "  Total files: $($response.total)" -ForegroundColor Gray
    Write-Host "  Files returned: $($response.files.Count)" -ForegroundColor Gray

    if ($response.files.Count -gt 0) {
        $f = $response.files[0]
        Write-Host "  First file:" -ForegroundColor Gray
        Write-Host "    ID: $($f.id)" -ForegroundColor Gray
        Write-Host "    Filename: $($f.filename)" -ForegroundColor Gray
        Write-Host "    MimeType: $($f.mimeType)" -ForegroundColor Gray
        Write-Host "    Has ciphertext: $($f.ciphertext.Length -gt 0)" -ForegroundColor Gray
        Write-Host "    Nonce: $($f.nonce)" -ForegroundColor Gray
    }
} catch {
    Write-Host "[FAIL] Error retrieving files: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`nTest 3: Download specific file" -ForegroundColor Yellow
try {
    if (-not $uploadedFileId) {
        Write-Host "  No uploaded file ID, skipping download test" -ForegroundColor Yellow
    } else {
        $headers = @{
            "Authorization" = "Bearer $user2Token"
        }

        $response = Invoke-RestMethod -Uri "$baseUrl/files/$uploadedFileId/download" `
            -Method GET `
            -Headers $headers `
            -ErrorAction Stop

        Write-Host "[PASS] File downloaded successfully" -ForegroundColor Green
        Write-Host "  ID: $($response.id)" -ForegroundColor Gray
        Write-Host "  Filename: $($response.filename)" -ForegroundColor Gray
        Write-Host "  MimeType: $($response.mimeType)" -ForegroundColor Gray
        Write-Host "  Ciphertext length: $($response.ciphertext.Length)" -ForegroundColor Gray
    }
} catch {
    Write-Host "[FAIL] Error downloading file: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`nTest 4: Upload multiple files" -ForegroundColor Yellow
try {
    for ($i = 1; $i -le 3; $i++) {
        $cipherResult = Generate-SampleFileCiphertext
        $ciphertext = $cipherResult[0]
        $cipherSize = $cipherResult[1]
        $iv = Generate-SampleIV
        $authTag = Generate-SampleAuthTag
        $nonce = Generate-SampleNonce
        $timestamp = (Get-Date).ToUniversalTime()
        $sequenceNumber = Get-NextSequenceNumber
        $filename = Generate-SampleFilename
        $mimeType = Generate-SampleMimeType

        $body = @{
            recipientId = $user2Id
            filename = $filename
            mimeType = $mimeType
            fileSize = $cipherSize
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

        $response = Invoke-RestMethod -Uri "$baseUrl/files" `
            -Method POST `
            -ContentType "application/json" `
            -Headers $headers `
            -Body $body `
            -ErrorAction Stop

        Write-Host "  File $i uploaded (ID: $($response.id))" -ForegroundColor Gray
    }
    Write-Host "[PASS] Multiple files uploaded successfully" -ForegroundColor Green
} catch {
    Write-Host "[FAIL] Error uploading multiple files: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "`n=== Step 4: Error Cases ===" -ForegroundColor Cyan

Write-Host "`nTest 5: Upload file to non-existent user (should fail)" -ForegroundColor Yellow
try {
    $cipherResult = Generate-SampleFileCiphertext
    $ciphertext = $cipherResult[0]
    $cipherSize = $cipherResult[1]
    $iv = Generate-SampleIV
    $authTag = Generate-SampleAuthTag
    $nonce = Generate-SampleNonce
    $timestamp = (Get-Date).ToUniversalTime()
    $sequenceNumber = Get-NextSequenceNumber
    $filename = Generate-SampleFilename
    $mimeType = Generate-SampleMimeType

    $body = @{
        recipientId = "507f1f77bcf86cd799439011"
        filename = $filename
        mimeType = $mimeType
        fileSize = $cipherSize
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

    $response = Invoke-RestMethod -Uri "$baseUrl/files" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 404) {
        Write-Host "[PASS] Expected error (404 Not Found): Recipient user not found" -ForegroundColor Green
    } elseif ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected error (400 Bad Request)" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

Write-Host "`nTest 6: Invalid IV length (should fail)" -ForegroundColor Yellow
try {
    $cipherResult = Generate-SampleFileCiphertext
    $ciphertext = $cipherResult[0]
    $cipherSize = $cipherResult[1]
    # 16-byte IV instead of 12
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
    $filename = Generate-SampleFilename
    $mimeType = Generate-SampleMimeType

    $body = @{
        recipientId = $user2Id
        filename = $filename
        mimeType = $mimeType
        fileSize = $cipherSize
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

    $response = Invoke-RestMethod -Uri "$baseUrl/files" `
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

Write-Host "`nTest 7: Invalid authTag length (should fail)" -ForegroundColor Yellow
try {
    $cipherResult = Generate-SampleFileCiphertext
    $ciphertext = $cipherResult[0]
    $cipherSize = $cipherResult[1]
    $iv = Generate-SampleIV
    # 12-byte auth tag instead of 16
    $bytes = New-Object byte[] 12
    $random = New-Object System.Random
    for ($i = 0; $i -lt 12; $i++) {
        $bytes[$i] = $random.Next(0, 256)
    }
    $invalidAuthTag = [Convert]::ToBase64String($bytes)
    $nonce = Generate-SampleNonce
    $timestamp = (Get-Date).ToUniversalTime()
    $sequenceNumber = Get-NextSequenceNumber
    $filename = Generate-SampleFilename
    $mimeType = Generate-SampleMimeType

    $body = @{
        recipientId = $user2Id
        filename = $filename
        mimeType = $mimeType
        fileSize = $cipherSize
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

    $response = Invoke-RestMethod -Uri "$baseUrl/files" `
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

Write-Host "`nTest 8: Duplicate nonce (should fail)" -ForegroundColor Yellow
try {
    if (-not $firstFileNonce) {
        Write-Host "  No stored nonce from first file, skipping duplicate nonce test" -ForegroundColor Yellow
    } else {
        $cipherResult = Generate-SampleFileCiphertext
        $ciphertext = $cipherResult[0]
        $cipherSize = $cipherResult[1]
        $iv = Generate-SampleIV
        $authTag = Generate-SampleAuthTag
        $duplicateNonce = $firstFileNonce
        $timestamp = (Get-Date).ToUniversalTime()
        $sequenceNumber = Get-NextSequenceNumber
        $filename = Generate-SampleFilename
        $mimeType = Generate-SampleMimeType

        $body = @{
            recipientId = $user2Id
            filename = $filename
            mimeType = $mimeType
            fileSize = $cipherSize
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

        $response = Invoke-RestMethod -Uri "$baseUrl/files" `
            -Method POST `
            -ContentType "application/json" `
            -Headers $headers `
            -Body $body `
            -ErrorAction Stop

        Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
    }
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected error (400 Bad Request): Duplicate nonce detected" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

Write-Host "`nTest 9: Invalid file size (too large, should fail)" -ForegroundColor Yellow
try {
    $cipherResult = Generate-SampleFileCiphertext
    $ciphertext = $cipherResult[0]
    # fileSize larger than 10MB limit
    $tooLargeSize = 11 * 1024 * 1024
    $iv = Generate-SampleIV
    $authTag = Generate-SampleAuthTag
    $nonce = Generate-SampleNonce
    $timestamp = (Get-Date).ToUniversalTime()
    $sequenceNumber = Get-NextSequenceNumber
    $filename = Generate-SampleFilename
    $mimeType = Generate-SampleMimeType

    $body = @{
        recipientId = $user2Id
        filename = $filename
        mimeType = $mimeType
        fileSize = $tooLargeSize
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

    $response = Invoke-RestMethod -Uri "$baseUrl/files" `
        -Method POST `
        -ContentType "application/json" `
        -Headers $headers `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected error (400 Bad Request): File size too large" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

Write-Host "`n=== Testing Complete ===" -ForegroundColor Cyan
Write-Host "`nNote: Use MongoDB MCP tools to verify Files collection structure and data" -ForegroundColor Gray
Write-Host "  - Check files collection exists" -ForegroundColor Gray
Write-Host "  - Verify file document structure and ciphertext type" -ForegroundColor Gray
Write-Host "  - Check indexes are created (uploaderId, recipientId, nonce, timestamp, sequenceNumber)" -ForegroundColor Gray
Write-Host "  - Verify no plaintext content exists" -ForegroundColor Gray


