# View Security Logs

# View all security logs
Invoke-RestMethod -Uri "http://localhost:3000/security-logs?limit=50" -Method GET -Headers @{Authorization="Bearer YOUR_JWT_TOKEN"}

# View failed authentication attempts
Invoke-RestMethod -Uri "http://localhost:3000/security-logs/failed-auth?limit=20" -Method GET -Headers @{Authorization="Bearer YOUR_JWT_TOKEN"}

# View security threats (replay attacks, invalid signatures, decrypt failures)
Invoke-RestMethod -Uri "http://localhost:3000/security-logs/threats?limit=20" -Method GET -Headers @{Authorization="Bearer YOUR_JWT_TOKEN"}

# View security statistics
Invoke-RestMethod -Uri "http://localhost:3000/security-logs/statistics" -Method GET -Headers @{Authorization="Bearer YOUR_JWT_TOKEN"}

# View logs by event type (replace AUTH_LOGIN_SUCCESS with desired event type)
Invoke-RestMethod -Uri "http://localhost:3000/security-logs?eventType=AUTH_LOGIN_SUCCESS&limit=20" -Method GET -Headers @{Authorization="Bearer YOUR_JWT_TOKEN"}

# View logs by date range
$startDate = "2025-01-01"
$endDate = "2025-12-31"
Invoke-RestMethod -Uri "http://localhost:3000/security-logs/date-range?startDate=$startDate&endDate=$endDate" -Method GET -Headers @{Authorization="Bearer YOUR_JWT_TOKEN"}
