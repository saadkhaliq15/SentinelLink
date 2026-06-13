## Product Deployment Guide

> **Purpose:** Document how this product is deployed to each environment (dev/stage/prod), including configurations, steps, and rollback strategy.

Fill this out with **project-specific** infra, tooling, and commands.

---

### 1. Deployment overview

- **Product / service name**: Secure End-to-End Encrypted Messaging & File-Sharing System
- **Environments** (dev, QA, staging, production, etc.):
  - **Development**: Local development on Windows
  - **Production**: Not applicable (academic project, local deployment only)
- **Primary deployment model** (e.g., Docker on VM, Kubernetes, serverless, PaaS like Vercel/Netlify/Render):
  - **Frontend**: Next.js development server (local)
  - **Backend**: NestJS development server (local)
  - **Database**: MongoDB via Docker Compose (local)
- **Key dependencies** (databases, queues, third-party APIs, etc.):
  - MongoDB database (via docker-compose)
  - Node.js runtime
  - pnpm package manager
- **Change frequency** (e.g., multiple times per day, weekly releases):
  - Development: As needed during development
  - Production: Not applicable (academic project)

---

### 2. Prerequisites and access

List everything needed before someone can deploy:

- **Required permissions / roles**:
  - Local file system access
  - Docker Desktop access (for MongoDB)
  - Terminal/PowerShell access

- **Required tools / CLIs**:
  - `pnpm` (v8 or higher)
  - `docker` and `docker-compose` (via Docker Desktop)
  - `node` (v18 or higher)
  - `git` (for cloning repository)

- **Deployment accounts / service principals**:
  - None required (local deployment)

---

### 3. Environments and URLs

Document each environment clearly:

- **Development**:
  - **URL**: `http://localhost:3000` (frontend), `http://localhost:3001` (backend), `http://localhost:8081` (MongoDB previewer)
  - **Infra / hosting**: Local development servers
  - **Purpose**: Local development and testing

- **Staging / QA**:
  - Not applicable (academic project)

- **Production**:
  - Not applicable (academic project, local deployment only)

---

### 4. Deployment architecture

Summarize how the system is deployed:

- **Components**:
  - `frontend`: Next.js application (port 3000)
  - `backend`: NestJS application (port 3001)
  - `mongodb`: MongoDB database (port 27017, via Docker)
  - `mongo-express`: MongoDB previewer/admin interface (port 8081, via Docker)

- **Topology**:
  - Monorepo structure (frontend and backend in separate directories)
  - Components deployed independently (separate processes)
  - MongoDB via Docker Compose

- **CI/CD pipelines**:
  - Not implemented (academic project)
  - Manual deployment process

---

### 5. Configuration and secrets

- **Config strategy**:
  - Environment variables via `.env` files
  - Separate `.env` files for frontend and backend
  - `.env.example` files as templates

- **Per-environment config**:
  - **Development**: Local URLs, local MongoDB connection
  - **Production**: Not applicable

- **Secrets management**:
  - Secrets stored in `.env` files (not committed to git)
  - `.env.example` files provide templates
  - No external secrets manager (local development only)

Mention any manual steps required when adding or updating config.

**Note**: Never commit `.env` files with actual secrets. Always use `.env.example` as template.

---

### 6. Standard deployment workflow

Describe the **normal** deployment flow, from code change to production:

1. **Create a change**:
   - Make code changes in feature branch
   - Test locally
2. **Run tests locally / in CI**:
   - Run unit tests (if available)
   - Manual testing
3. **Merge and trigger deploy**:
   - Merge to main branch
   - Deploy manually (start services)
4. **Post-deploy verification**:
   - Verify services are running
   - Test basic functionality

---

### 7. Environment-specific deployment steps

#### 7.1 Development / preview environments

Explain how developers can deploy to dev/preview:

- **Manual deployment**:

```bash
# Start MongoDB
docker-compose up -d

# Start backend (in separate terminal)
cd backend
pnpm install
pnpm dev

# Start frontend (in separate terminal)
cd frontend
pnpm install
pnpm dev
```

- **CI-based deployment**:
  - Not implemented (academic project)

#### 7.2 Staging / QA

- Not applicable (academic project)

#### 7.3 Production

- Not applicable (academic project, local deployment only)

---

### 8. Post-deployment verification (smoke tests)

Immediately after deployment, how do you verify that it worked?

- **URLs / endpoints to check**:
  - Frontend: `http://localhost:3000` (should load application)
  - Backend health: `http://localhost:3001/health` (should return health status)
  - MongoDB previewer: `http://localhost:8081` (should show mongo-express login page)
  - MongoDB: `docker ps` (should show MongoDB and mongo-express containers running)

- **Automated checks**:
  - Not implemented (academic project)

- **Manual checks**:
  - [ ] MongoDB container is running
  - [ ] MongoDB previewer (mongo-express) container is running
  - [ ] MongoDB previewer is accessible at `http://localhost:8081` (login: admin/admin)
  - [ ] Backend server is running and health endpoint returns OK
  - [ ] Frontend loads without errors
  - [ ] User can register and log in
  - [ ] Key generation works
  - [ ] Messages can be sent and received

---

### 9. Rollback and recovery

Document how to safely **undo** a bad deployment:

- **Rollback strategy**:
  - Git revert + restart services
  - Stop services, revert code, restart services

- **Commands / pipeline to roll back**:

```bash
# Stop services
docker-compose down
# Stop backend and frontend (Ctrl+C in terminals)

# Revert code
git revert <bad_commit_sha>
# Or checkout previous commit
git checkout <previous_commit_sha>

# Restart services
docker-compose up -d
cd backend; pnpm dev
cd frontend; pnpm dev
```

- **Data considerations**:
  - MongoDB data persists in Docker volume
  - Reverting code does not affect database data
  - Database migrations: Not applicable (MongoDB is schema-less)

---

### 10. Monitoring, logging, and alerts

- **Monitoring tools**:
  - Not implemented (academic project)
  - Manual monitoring via console logs

- **Key dashboards**:
  - Not implemented (academic project)

- **Alerting**:
  - Not implemented (academic project)
  - Manual error detection via logs

Include notes on what to check first when something looks wrong after a deploy.

**Checklist**:
- Backend console logs for errors
- Frontend browser console for errors
- MongoDB logs: `docker-compose logs mongodb`
- Network connectivity between frontend and backend

---

### 11. Release strategy and versioning

- **Versioning scheme**:
  - Not implemented (academic project)
  - Git commits used for version tracking

- **Release notes**:
  - Not implemented (academic project)
  - Git commit messages document changes

- **Feature flags**:
  - Not implemented (academic project)
  - All features enabled by default

---

### 12. Common issues and troubleshooting

List frequent deployment-related problems and fixes:

- **Issue 1: MongoDB connection error**
  - **Symptom**: Backend fails to connect to MongoDB
  - **Likely cause**: MongoDB container not running
  - **Fix**: 
    ```bash
    docker-compose up -d
    # Wait a few seconds for MongoDB to start
    ```

- **Issue 2: Port already in use**
  - **Symptom**: Error "EADDRINUSE: address already in use"
  - **Likely cause**: Another process using port 3000 or 3001
  - **Fix**: 
    ```powershell
    # Find process using port
    netstat -ano | findstr :3001
    # Kill process (replace PID)
    taskkill /PID <PID> /F
    ```

- **Issue 3: Environment variables not loaded**
  - **Symptom**: Application fails with missing environment variables
  - **Likely cause**: `.env` file not created or incorrect
  - **Fix**: 
    ```bash
    # Copy example file
    copy .env.example .env
    # Edit .env with correct values
    ```

---

### 13. References

- Links to:
  - [System design](system-design.md) / infra design docs
  - [Product setup guide](product-setup.md) (local dev)
  - [Product testing guide](product-testing.md) (optional)

