# Security Logging Documentation

## Overview
This project implements comprehensive security logging and auditing to track all security-relevant events across the application.

## Logged Events

### Authentication Events
- **AUTH_LOGIN_SUCCESS**: Successful user login
- **AUTH_LOGIN_FAILED**: Failed login attempt (wrong credentials)
- **AUTH_REGISTER_SUCCESS**: Successful user registration
- **AUTH_REGISTER_FAILED**: Failed registration attempt

### Key Exchange Events
- **KEY_EXCHANGE_INITIATED**: New key exchange initiated between users
- **KEY_EXCHANGE_COMPLETED**: Key exchange successfully completed
- **KEY_EXCHANGE_FAILED**: Key exchange failed (expired, unauthorized, etc.)

### Message Events
- **MESSAGE_SENT**: Encrypted message successfully sent
- **MESSAGE_RECEIVED**: Encrypted message received
- **MESSAGE_DECRYPT_FAILED**: Failed to decrypt a message

### Security Threat Events
- **REPLAY_ATTACK_DETECTED**: Duplicate nonce detected (potential replay attack)
- **INVALID_SIGNATURE**: Invalid digital signature detected

### File Events
- **FILE_UPLOAD_SUCCESS**: File successfully uploaded
- **FILE_UPLOAD_FAILED**: File upload failed
- **FILE_DOWNLOAD_SUCCESS**: File successfully downloaded
- **FILE_DOWNLOAD_FAILED**: File download failed (not found, unauthorized, etc.)
- **SERVER_METADATA_ACCESS**: Server accessed file metadata

## Log Structure

Each security log entry contains:
- `eventType`: Type of security event (see above)
- `userId`: ID of the user involved (if applicable)
- `username`: Username of the user (if applicable)
- `ipAddress`: IP address of the request
- `metadata`: Additional context-specific data
- `errorMessage`: Error message (for failed events)
- `timestamp`: When the event occurred

## Log Storage

Logs are stored in two locations:

1. **MongoDB Database**: All logs are stored in the `securitylogs` collection for querying and analysis
2. **File System**: Logs are also written to files in the `backend/logs/` directory:
   - `security-combined.log`: All security events
   - `security-error.log`: Only error-level events

## Accessing Logs

### API Endpoints

All endpoints require JWT authentication.

#### Get All Logs
```
GET /security-logs?limit=100&eventType=AUTH_LOGIN_FAILED&userId=USER_ID
```

Query parameters:
- `limit`: Maximum number of logs to return (default: 100)
- `eventType`: Filter by specific event type
- `userId`: Filter by specific user

#### Get Failed Authentication Attempts
```
GET /security-logs/failed-auth?limit=50
```

Returns all failed login and registration attempts.

#### Get Security Threats
```
GET /security-logs/threats?limit=50
```

Returns detected replay attacks, invalid signatures, and decryption failures.

#### Get Statistics
```
GET /security-logs/statistics
```

Returns aggregated statistics about security events.

#### Get Logs by Date Range
```
GET /security-logs/date-range?startDate=2025-01-01&endDate=2025-12-31
```

Returns logs within the specified date range.

## Usage Examples

See `backend/test-scripts/view-security-logs.ps1` for PowerShell examples.

### View Recent Failed Login Attempts
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/security-logs/failed-auth?limit=20" `
  -Method GET `
  -Headers @{Authorization="Bearer YOUR_JWT_TOKEN"}
```

### View All Replay Attacks
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/security-logs/threats" `
  -Method GET `
  -Headers @{Authorization="Bearer YOUR_JWT_TOKEN"}
```

## For Reports

To include logs in your project report:

1. **Authentication Logs**: Show both successful and failed authentication attempts
2. **Key Exchange Logs**: Demonstrate the key exchange protocol in action
3. **Replay Attack Detection**: Show logs of detected replay attacks
4. **File Access Logs**: Show encrypted file upload/download with metadata access
5. **Statistics**: Include aggregated statistics showing security event distribution

Example query for report data:
```javascript
// Get comprehensive security overview
const stats = await fetch('/security-logs/statistics');
const threats = await fetch('/security-logs/threats?limit=10');
const failedAuth = await fetch('/security-logs/failed-auth?limit=10');
```

## Console Output

All security events are also logged to the console during development with color-coded severity levels:
- **Info**: Green (successful operations)
- **Error**: Red (failures, threats, unauthorized access)

## Best Practices

1. Regularly review security logs for suspicious activity
2. Monitor failed authentication attempts for brute force attacks
3. Investigate all replay attack detections
4. Track key exchange failures to identify potential security issues
5. Use date range queries for periodic security audits
