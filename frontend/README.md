# CampusIQ

## Local full-stack setup

### Database

Use an Oracle database and create a schema user with permission to create and alter tables. Run `database/schema.sql` once, followed by `database/sample-data.sql`, in that schema. The sample script creates the starter departments, classes, and subjects used by the registration and assignment screens.

The backend also uses Hibernate `ddl-auto=update` to add or update mapped columns. It does not create an Oracle database or schema for you.

### Backend

From the repository root, create a local backend environment file and edit it with your Oracle credentials and a random `JWT_SECRET` with at least 32 characters:

```powershell
Set-Location frontend\backend
Copy-Item .env.example .env
notepad .env
mvn spring-boot:run
```

Spring imports `.env` when the backend starts from its directory. Replace `DATABASE_PASSWORD` with the actual password for the Oracle schema user and replace `JWT_SECRET` with a random value of at least 32 characters; otherwise startup will fail. A connection error such as `ORA-01005` means the password is missing or incorrect. Optionally set both bootstrap admin values to create an administrator on first startup; the password must be at least 12 characters. If the account already exists, startup leaves it unchanged. Local `.env` files are git-ignored.

### Frontend

From `frontend`:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Vite proxies `/api` requests to `http://localhost:8080`. Use the administrator credentials set above to sign in, then create faculty and students. The frontend CRUD, attendance, marks, reports, profile, and exam data use the Spring API and Oracle persistence.

Password recovery is not available until an email/reset-token provider is configured; the backend returns an explicit `501` response for those operations.
