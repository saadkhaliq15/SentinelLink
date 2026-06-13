## Product Setup Guide

> **Purpose:** Document how to set up and run this product locally for development, testing, and basic verification.

Fill this out with **project-specific** commands and steps.

---

### 1. Overview

- **Repository URL**: (To be added when repository is created)
- **Main technologies** (frontend, backend, database, etc.):
  - Frontend: Next.js (React), Tailwind CSS, ShadCN UI
  - Backend: NestJS (Node.js + Express)
  - Database: MongoDB
  - Cryptography: Web Crypto API (browser), Node.js crypto module
- **Recommended tooling** (Node version manager, package manager, Python version, etc.):
  - Node.js (v18 or higher)
  - pnpm (v8 or higher)
  - Docker Desktop for Windows
  - Git

---

### 2. Prerequisites

List everything that must be installed before a developer can run the project:

- **Operating system(s) supported**:
  - Windows 10/11 (primary development environment)

- **Required tools**:
  - **Node.js**: Version 18 or higher
    - Download from [nodejs.org](https://nodejs.org/)
    - Verify installation: `node --version`
  - **pnpm**: Version 8 or higher
    - Install via npm: `npm install -g pnpm`
    - Verify installation: `pnpm --version`
  - **Docker Desktop**: Latest version for Windows
    - Download from [docker.com](https://www.docker.com/products/docker-desktop/)
    - Verify installation: `docker --version`
  - **Git**: Latest version
    - Download from [git-scm.com](https://git-scm.com/download/win)
    - Verify installation: `git --version`

- **Accounts / access**:
  - None required (all services run locally)

---

### 3. Cloning and initial setup

Describe how to get the code and install dependencies.

- **Clone the repository**:

```bash
git clone <REPO_URL>
cd InfoSecProject
```

- **Install dependencies**:

```bash
# Install frontend dependencies
cd frontend
pnpm install

# Install backend dependencies
cd ../backend
pnpm install
```

---

### 4. Environment configuration

Explain how to configure environment variables and secrets.

- **Environment files**:

Create environment files by copying the example files:

```bash
# Frontend
cd frontend
copy .env.example .env

# Backend
cd ../backend
copy .env.example .env
```

- **Key variables and what they mean**:

**Frontend (`.env`)**:
- `NEXT_PUBLIC_API_URL`: Backend API base URL (default: `http://localhost:3001`)
- `NEXT_PUBLIC_WS_URL`: WebSocket URL for real-time features (optional, default: `ws://localhost:3001`)

**Backend (`.env`)**:
- `PORT`: Backend server port (default: `3001`)
- `MONGODB_URI`: MongoDB connection string (default: `mongodb://localhost:27017/e2ee-messaging`)
- `JWT_SECRET`: Secret key for JWT tokens (generate a random string)
- `BCRYPT_ROUNDS`: Number of bcrypt rounds for password hashing (default: `10`)

Mention any secrets that cannot be checked into source control and where to obtain them.

**Note**: The `.env` files are gitignored. Never commit actual `.env` files with real secrets.

---

### 5. Local services (databases, queues, etc.)

Document how to start required infrastructure locally.

- **With Docker (preferred)**:

Start MongoDB using docker-compose from the project root:

```bash
# From project root
docker-compose up -d
```

This will start MongoDB on port 27017. The database will persist data in a Docker volume.

To stop MongoDB:

```bash
docker-compose down
```

To view MongoDB logs:

```bash
docker-compose logs -f mongodb
```

- **MongoDB Previewer (mongo-express)**:

A web-based MongoDB admin interface is included. After starting docker-compose, access it at:
- **URL**: `http://localhost:8081`
- **Username**: `admin`
- **Password**: `admin`

The MongoDB previewer allows you to:
- Browse databases and collections
- View and edit documents
- Run queries
- Monitor database statistics

**Note**: Default credentials are for local development only. Change them in production environments.

- **Database migrations / seed data**:

MongoDB is schema-less, so no migrations are required. However, you may want to create indexes:

```bash
# Connect to MongoDB via CLI (optional, for manual operations)
docker exec -it info-sec-project-mongodb mongosh

# Or use the web interface at http://localhost:8081
```

---

### 6. Running the application locally

Break down by component if the system is multi-service.

- **Backend**:

```bash
cd backend
pnpm dev
```

The backend will start on `http://localhost:3001` (or the port specified in `.env`).

Verify the backend is running:
- Open `http://localhost:3001/health` in a browser (should return health status)
- Check console for "Application is running on: http://localhost:3001"

- **Frontend / dashboard / web app**:

```bash
cd frontend
pnpm dev
```

The frontend will start on `http://localhost:3000` (Next.js default).

Verify the frontend is running:
- Open `http://localhost:3000` in a browser
- You should see the application interface

- **Other services**:

No additional services are required for basic operation.

**Startup order**:
1. Start MongoDB and MongoDB previewer (docker-compose)
2. Start backend
3. Start frontend
4. (Optional) Access MongoDB previewer at `http://localhost:8081`

**Note**: On Windows, use separate terminal windows or PowerShell tabs for each service, or use `;` instead of `&&` for sequential commands:

```powershell
# Example: Start backend, then frontend (in same terminal)
cd backend; pnpm dev; cd ../frontend; pnpm dev
```

---

### 7. Basic smoke test

Provide a minimal checklist to confirm everything is wired correctly:

- [ ] MongoDB is running (check with `docker ps`)
- [ ] MongoDB previewer is accessible at `http://localhost:8081` (login: admin/admin)
- [ ] Backend is running and health endpoint returns OK (`http://localhost:3001/health`)
- [ ] Frontend loads on `http://localhost:3000`
- [ ] You can access the registration/login screen
- [ ] You can create a new user account
- [ ] RSA key pair is generated on registration (check browser console/IndexedDB)
- [ ] You can log in with created credentials

Optionally, add links or commands to run:

```bash
# Run backend tests (if available)
cd backend
pnpm test

# Run frontend tests (if available)
cd frontend
pnpm test
```

---

### 8. Common issues and troubleshooting

List frequent setup problems and resolutions:

- **Issue 1: MongoDB connection error**
  - Symptom: Backend fails to connect to MongoDB
  - Likely cause: MongoDB container is not running
  - Fix: 
    ```bash
    docker-compose up -d
    # Wait a few seconds for MongoDB to start
    ```

- **Issue 2: Port already in use**
  - Symptom: Error "EADDRINUSE: address already in use"
  - Likely cause: Another process is using port 3000 or 3001
  - Fix: 
    - Change port in `.env` file, or
    - Stop the process using the port:
      ```powershell
      # Find process using port 3001
      netstat -ano | findstr :3001
      # Kill process (replace PID with actual process ID)
      taskkill /PID <PID> /F
      ```

- **Issue 3: pnpm command not found**
  - Symptom: `pnpm: command not found` or `pnpm: The term 'pnpm' is not recognized`
  - Likely cause: pnpm is not installed or not in PATH
  - Fix: 
    ```bash
    npm install -g pnpm
    # Restart terminal/PowerShell
    ```

- **Issue 4: Web Crypto API not available**
  - Symptom: Errors related to `crypto.subtle` or `window.crypto`
  - Likely cause: Running in non-HTTPS environment or unsupported browser
  - Fix: 
    - Use modern browser (Chrome, Firefox, Edge)
    - Ensure frontend is served over HTTPS in production
    - For local development, HTTP is acceptable for Web Crypto API

- **Issue 5: IndexedDB not working**
  - Symptom: Private keys not persisting after page refresh
  - Likely cause: Browser blocking IndexedDB or private browsing mode
  - Fix: 
    - Disable private/incognito mode
    - Check browser console for IndexedDB errors
    - Ensure browser allows local storage

---

### 9. Keeping your environment up to date

- How to pull latest changes and re-run setup steps:

```bash
git pull
cd frontend
pnpm install
cd ../backend
pnpm install
```

- Any migrations or manual steps typically needed when updating:

```bash
# If MongoDB schema changes, you may need to:
# 1. Stop services
docker-compose down

# 2. Remove MongoDB volume (WARNING: This deletes all data)
docker volume rm info-sec-project_mongodb-data

# 3. Restart MongoDB
docker-compose up -d
```

**Note**: Only do this in development. Never delete production data volumes.

---

### 10. References

- Links to:
  - [Product design doc](product-design.md)
  - [System design doc](system-design.md)
  - [Product deployment doc](product-deployment.md) (optional)
  - [Product testing doc](product-testing.md) (optional)
  - [Project Requirements](../INFORMATION%20SECURITY%20–%20SEMESTER%20PROJECT.md)

