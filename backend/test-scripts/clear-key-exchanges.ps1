# PowerShell script to clear all key exchanges from MongoDB
# Use this if you need to reset key exchanges for testing

$baseUrl = "http://localhost:3001"

Write-Host "=== Clearing Key Exchanges ===" -ForegroundColor Cyan
Write-Host "This script will help you clear key exchanges using MongoDB MCP tools" -ForegroundColor Yellow
Write-Host ""
Write-Host "To clear key exchanges manually:" -ForegroundColor Gray
Write-Host "1. Use MongoDB MCP tool: mcp_info-sec-project-mongodb_find" -ForegroundColor Gray
Write-Host "2. Database: infosec_project" -ForegroundColor Gray
Write-Host "3. Collection: keyexchanges" -ForegroundColor Gray
Write-Host "4. Delete all documents with status 'pending' or 'in_progress'" -ForegroundColor Gray
Write-Host ""
Write-Host "Or use MongoDB shell:" -ForegroundColor Gray
Write-Host "  db.keyexchanges.deleteMany({})" -ForegroundColor Cyan

