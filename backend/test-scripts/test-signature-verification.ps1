# PowerShell script to test signature verification
# This helps diagnose signature verification issues

$baseUrl = "http://localhost:3001"

Write-Host "=== Signature Verification Diagnostic ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "This script helps diagnose signature verification issues." -ForegroundColor Yellow
Write-Host "The issue is likely that the public key on the server doesn't match" -ForegroundColor Gray
Write-Host "the private key being used to sign messages." -ForegroundColor Gray
Write-Host ""
Write-Host "Solution:" -ForegroundColor Cyan
Write-Host "1. Log out both alice and bob from the frontend" -ForegroundColor White
Write-Host "2. Clear browser IndexedDB (Application tab -> IndexedDB -> Delete)" -ForegroundColor White
Write-Host "3. Log back in - this will regenerate keys and update public keys on server" -ForegroundColor White
Write-Host "4. Try key exchange again" -ForegroundColor White
Write-Host ""
Write-Host "Or use MongoDB to check current public keys:" -ForegroundColor Cyan
Write-Host "  docker exec -it info-sec-project-mongodb mongosh" -ForegroundColor White
Write-Host "  use e2ee-messaging" -ForegroundColor White
Write-Host "  db.users.find({username: {\$in: ['alice', 'bob']}}, {username: 1, publicKey: 1, updatedAt: 1})" -ForegroundColor White

