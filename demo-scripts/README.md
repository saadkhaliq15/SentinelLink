# MITM Attack - Practical Demo Scripts

This directory contains scripts to demonstrate MITM attacks and their prevention.

## Quick Start

### 1. Create Test Users
```powershell
cd c:\Study\Projects\InfoSecProject\backend
node demo-scripts/create-test-users.js
```

### 2. Start Services
```powershell
# Terminal 1: Start backend
cd backend
pnpm run start:dev

# Terminal 2: Start frontend  
cd frontend
pnpm run dev
```

### 3. Run Demonstrations
Follow the guides:
- `vulnerable-demo.md` - Show MITM attack succeeding
- `protected-demo.md` - Show signature protection working
- `spoofing-demo.md` - Show sender authentication

## Files

- `create-test-users.js` - Creates Alice, Bob, and Mallory accounts
- `mitm-attack-simulator.js` - Simulates MITM attack
- `verify-signatures.js` - Tests signature verification
- `vulnerable-demo.md` - Step-by-step vulnerable system demo
- `protected-demo.md` - Step-by-step protected system demo
- `spoofing-demo.md` - Sender spoofing prevention demo

## Evidence Collection

All demos include:
- Screenshots to capture
- Console logs to save
- API requests to document
- Database queries to run

Save all evidence in `evidence/` folder for your report.
