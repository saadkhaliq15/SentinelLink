# PowerShell script to test authentication endpoints
# Make sure MongoDB and backend server are running before executing

$baseUrl = "http://localhost:3001"

Write-Host "=== Testing User Authentication Endpoints ===" -ForegroundColor Cyan
Write-Host "Backend URL: $baseUrl`n" -ForegroundColor Gray

Write-Host "=== Testing User Registration ===" -ForegroundColor Cyan

# Test 1: Valid registration
Write-Host "`nTest 1: Valid registration" -ForegroundColor Yellow
try {
    $body = @{
        username = "testuser"
        password = "testpass123"
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[PASS] Success! User registered" -ForegroundColor Green
    Write-Host "  User ID: $($response.userId)" -ForegroundColor Gray
    Write-Host "  Username: $($response.username)" -ForegroundColor Gray
    Write-Host "  Token: $($response.token.Substring(0, 50))..." -ForegroundColor Gray
} catch {
    Write-Host "[FAIL] Error: $($_.Exception.Message)" -ForegroundColor Red
    if ($_.Exception.Response) {
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            $reader.Close()
            Write-Host "  Response: $responseBody" -ForegroundColor Yellow
        } catch {
            Write-Host "  Could not read error response" -ForegroundColor Red
        }
    }
}

# Test 2: Duplicate username
Write-Host "`nTest 2: Duplicate username (should fail)" -ForegroundColor Yellow
try {
    $body = @{
        username = "testuser"
        password = "anotherpass123"
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/register" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 409) {
        Write-Host "[PASS] Expected error (409 Conflict): Username already exists" -ForegroundColor Green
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

# Test 3: Invalid username (too short)
Write-Host "`nTest 3: Invalid username (too short)" -ForegroundColor Yellow
try {
    $body = @{
        username = "ab"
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

# Test 4: Invalid password (too short)
Write-Host "`nTest 4: Invalid password (too short)" -ForegroundColor Yellow
try {
    $body = @{
        username = "newuser"
        password = "short"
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

# Test 5: Invalid username format (special characters)
Write-Host "`nTest 5: Invalid username format (special characters)" -ForegroundColor Yellow
try {
    $body = @{
        username = "user@name"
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
        Write-Host "[PASS] Expected validation error (400 Bad Request)" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code" -ForegroundColor Red
    }
}

Write-Host "`n=== Testing User Login ===" -ForegroundColor Cyan

# Test 6: Valid login
Write-Host "`nTest 6: Valid login" -ForegroundColor Yellow
try {
    $body = @{
        username = "testuser"
        password = "testpass123"
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/login" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[PASS] Success! User logged in" -ForegroundColor Green
    Write-Host "  User ID: $($response.userId)" -ForegroundColor Gray
    Write-Host "  Username: $($response.username)" -ForegroundColor Gray
    Write-Host "  Token: $($response.token.Substring(0, 50))..." -ForegroundColor Gray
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

# Test 7: Invalid password
Write-Host "`nTest 7: Invalid password (should fail)" -ForegroundColor Yellow
try {
    $body = @{
        username = "testuser"
        password = "wrongpassword"
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/login" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 401) {
        Write-Host "[PASS] Expected error (401 Unauthorized): Invalid credentials" -ForegroundColor Green
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            $reader.Close()
            $errorObj = $responseBody | ConvertFrom-Json
            if ($errorObj.message) {
                Write-Host "  Message: $($errorObj.message)" -ForegroundColor Gray
            }
        } catch {}
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

# Test 8: Non-existent user
Write-Host "`nTest 8: Non-existent user (should fail)" -ForegroundColor Yellow
try {
    $body = @{
        username = "nonexistent"
        password = "somepassword"
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/login" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 401) {
        Write-Host "[PASS] Expected error (401 Unauthorized): Invalid credentials (generic message)" -ForegroundColor Green
        try {
            $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
            $responseBody = $reader.ReadToEnd()
            $reader.Close()
            $errorObj = $responseBody | ConvertFrom-Json
            if ($errorObj.message) {
                Write-Host "  Message: $($errorObj.message)" -ForegroundColor Gray
            }
        } catch {}
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

# Test 9: Missing credentials
Write-Host "`nTest 9: Missing credentials" -ForegroundColor Yellow
try {
    $body = @{
        username = ""
        password = ""
    } | ConvertTo-Json -Compress

    $response = Invoke-RestMethod -Uri "$baseUrl/auth/login" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "[FAIL] Unexpected success!" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 400) {
        Write-Host "[PASS] Expected validation error (400 Bad Request)" -ForegroundColor Green
    } else {
        Write-Host "[FAIL] Unexpected error code: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Red
    }
}

Write-Host "`n=== Testing Complete ===" -ForegroundColor Cyan
Write-Host "`nNote: Check MongoDB to verify password is hashed (not plaintext)" -ForegroundColor Gray
