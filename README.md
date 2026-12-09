# mdu

## Backend

Run locally from `backend/`:

```bash
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Azure SQL

The Azure App Service must use the Python 3.12 Linux runtime. That image includes
Microsoft ODBC Driver 18 for SQL Server.

Set these App Service environment variables:

```text
DATABASE_URL=mssql+aioodbc://USER:PASSWORD@SERVER.database.windows.net:1433/DATABASE?driver=ODBC+Driver+18+for+SQL+Server&Encrypt=yes&TrustServerCertificate=no
JWT_SECRET=<a random secret of at least 32 characters>
CORS_ORIGIN=https://<frontend-app>.azurewebsites.net
BOOTSTRAP_ADMIN_EMAIL=<initial admin email>
BOOTSTRAP_ADMIN_PASSWORD=<initial admin password, at least 8 characters>
SCM_DO_BUILD_DURING_DEPLOYMENT=true
```

URL-encode special characters in `USER` and `PASSWORD`. Configure the Azure SQL
server firewall to allow Azure services before running migrations.

Deploy the contents of `backend/` with server-side build enabled, then open the
App Service SSH console and run:

```bash
cd /home/site/wwwroot
source antenv/bin/activate
python -m alembic -c alembic-sqlserver.ini upgrade head
python -m app.scripts.bootstrap_admin
```

The bootstrap command creates the first Admin once and never changes an existing
user. Remove `BOOTSTRAP_ADMIN_PASSWORD` from App Service settings after it
succeeds.

Use this App Service startup command:

```bash
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

The original `alembic.ini` and `alembic/` migration history remain for the
existing PostgreSQL database. New Azure SQL databases use
`alembic-sqlserver.ini`.
