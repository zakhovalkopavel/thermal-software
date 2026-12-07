# Nginx SSL, Dev Workflow, Issues, and Production Ops

**Parent index:** [NGINX_ARCHITECTURE.md](./NGINX_ARCHITECTURE.md)

---

### Current layout

- Entrypoint `40-select-ssl-mode.sh`: if `ssl/cert.pem` + `key.pem` exist → HTTPS mode; else → **HTTP-only** (so nginx still starts)
- App routes: `conf.d/app-locations.inc` (bind-mounted)
- Templates: `docker/nginx/templates/default.{http,https}.conf`

```bash
# Production env (thermosolver.net HTTPS) → .env
make setup-production
make setup-secrets

# Let's Encrypt (required for real HTTPS)
make install-ssl-certs DOMAIN=thermosolver.net EMAIL=you@example.com STOP_NGINX=1 RELOAD=1

# Rebuild/restart nginx so entrypoint picks up certs
docker compose up -d --build nginx

# Local / emergency self-signed
make ssl-self-signed DOMAIN=localhost RELOAD=1
```

**SSL certificates location:**
```
docker/nginx/ssl/
├── cert.pem
└── key.pem
```

**Volume mount:**
```yaml
volumes:
  - ./docker/nginx/ssl:/etc/nginx/ssl:ro
```

---

## Development Workflow

### Access Services

**Through Nginx (recommended):**
```bash
# Frontend
curl http://localhost/

# Backend API
curl http://localhost/api/v1/health

# Swagger docs
curl http://localhost/api/docs

# Open in browser
open http://localhost          # Frontend
open http://localhost/api/docs # Swagger
```

**Direct Access (for debugging):**
```bash
# Backend (internal network)
docker-compose exec backend curl http://localhost:4000/health

# Frontend (internal network)
docker-compose exec frontend curl http://localhost:80/
```

### View Nginx Logs

```bash
# Access logs
docker-compose logs nginx

# Follow logs
docker-compose logs -f nginx

# Save to report
docker-compose logs nginx > tmp/reports/migrations/nginx-logs-$(date +%Y%m%d).log
```

### Reload Nginx Configuration

```bash
# After changing conf.d/default.conf
docker-compose exec nginx nginx -s reload

# Or restart container
docker-compose restart nginx
```

### Test Configuration

```bash
# Test nginx config syntax
docker-compose exec nginx nginx -t

# Should output: "test is successful"
```

---

## Common Issues & Solutions

### 1. Backend 502 Bad Gateway

**Symptom:**
```bash
curl http://localhost/api/v1/health
# 502 Bad Gateway
```

**Cause:** Backend not running or not accessible

**Fix:**
```bash
# Check backend is running
docker-compose ps backend

# Check backend health
docker-compose exec backend curl http://localhost:4000/health

# Restart backend
docker-compose restart backend
```

### 2. Frontend 502 Bad Gateway

**Symptom:**
```bash
curl http://localhost/
# 502 Bad Gateway
```

**Cause:** Frontend not running

**Fix:**
```bash
# Check frontend is running
docker-compose ps frontend

# Restart frontend
docker-compose restart frontend
```

### 3. CORS Errors

**Symptom:** Browser console shows CORS errors

**Fix:** Check nginx configuration has CORS headers:
```nginx
location /api/ {
    add_header 'Access-Control-Allow-Origin' '*' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type' always;
}
```

### 4. Can't Access Swagger

**Symptom:** http://localhost/api/docs returns 404

**Cause:** Backend not serving Swagger or route not configured

**Fix:**
```bash
# Check backend swagger endpoint
docker-compose exec backend curl http://localhost:4000/api/docs

# If works, check nginx config has /api/docs route
```

---

## Production Deployment

### 1. Install certificates (script)

Preferred path — uses Docker `certbot/certbot`, writes gitignored files under
`docker/nginx/ssl/`, and keeps Let's Encrypt state in `docker/nginx/ssl/letsencrypt/`:

```bash
# First issue (DNS A/AAAA must already point here; port 80 must be free)
make install-ssl-certs DOMAIN=yourdomain.com EMAIL=you@example.com STOP_NGINX=1 RELOAD=1

# Or call the script directly
./scripts/install-ssl-certs.sh issue \
  --domain yourdomain.com \
  --email you@example.com \
  --stop-nginx \
  --reload

# Host- or panel-provided files
./scripts/install-ssl-certs.sh install \
  --cert /path/to/fullchain.pem \
  --key /path/to/privkey.pem \
  --reload

# Manual renew (same flags cron uses)
make renew-ssl-certs STOP_NGINX=1 RELOAD=1
# or: ./scripts/install-ssl-certs.sh renew --cron

# Install automatic renew (user crontab, 1st and 15th at 03:17)
make install-ssl-renew-cron
# Run once now (logs → tmp/reports/ssl/renew-YYYYMM.log):
make renew-ssl-certs-cron
# Remove crontab entry:
make uninstall-ssl-renew-cron
```

Cron defaults: `17 3 1,15 * *` → `scripts/renew-ssl-certs-cron.sh` (override with
`SSL_RENEW_CRON_SCHEDULE`). Certbot only renews when due (~30 days before expiry);
the job still refreshes `docker/nginx/ssl/{cert,key}.pem` and reloads nginx when
needed. Compose does **not** renew certs by itself.

`STOP_NGINX=1` / `--cron` temporarily stops the compose `nginx` service so
standalone HTTP-01 can bind port 80. `STAGING=1` hits Let's Encrypt staging
(safer while testing).

After issue/renew/install, the script runs `chmod a+rx` on **directories** under
`docker/nginx/ssl/letsencrypt/` so BuildKit can walk the repo-root build context
(services like `source-extractor` / `python`). Certbot’s default `0700` on
`accounts/` otherwise breaks `docker compose build` with `permission denied`,
even though `.dockerignore` excludes `docker/nginx/ssl`. Private key **files**
stay mode `600`. If an old tree still fails:

```bash
sudo find docker/nginx/ssl/letsencrypt -type d -exec chmod a+rx {} +
```

Manual equivalent (same layout the script produces):

```bash
certbot certonly --standalone -d yourdomain.com
cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem docker/nginx/ssl/cert.pem
cp /etc/letsencrypt/live/yourdomain.com/privkey.pem docker/nginx/ssl/key.pem
```

### 2. Update nginx configuration
Enable HTTPS server block in `conf.d/default.conf` (see Production (HTTPS) above).

### 3. Environment Variables
```bash
# Update .env.production
HTTP_PORT=80
HTTPS_PORT=443
```

### 4. Deploy
```bash
docker compose -f compose.yml -f compose.production.yml up -d
```

---

## Monitoring & Performance

### Access Logs

Scanner probes are closed with `return 444` via `docker/nginx/conf.d/block-scanners.inc`
(included before `app-locations.inc` in the HTTP/HTTPS server templates).

Normal traffic and those blocks are split in `docker/nginx/nginx.conf`:

| Status | File inside container |
|--------|------------------------|
| other  | `/var/log/nginx/access.log` |
| `444`  | `/var/log/nginx/blocked.log` |

```bash
# Normal access log
docker compose exec nginx cat /var/log/nginx/access.log

# Blocked probes (status 444)
docker compose exec nginx cat /var/log/nginx/blocked.log

# Tail via Docker (often mirrors access.log when it is symlinked to stdout)
docker compose logs -f nginx | grep "GET"
```

### Access / probe report (ops)

Export allowlisted nginx log files and write TSV + `summary.txt` under `tmp/reports/nginx/`:

```bash
make nginx-access-report
# production stack:
make nginx-access-report COMPOSE_FILES="-f compose.yml -f compose.production.yml"
```

Implementation: `scripts/nginx-access-report.sh` + `scripts/nginx_access_report.py`.

Security notes:

- Analyzer runs in the **`python` compose service** (`docker compose run --no-deps`),
  **not** `source-extractor`.
- `PYTHONPATH` is cleared for that run so `vendor/source-extract` is not importable.
- Shell only `docker compose exec nginx cat` of fixed basenames (`access.log`,
  `blocked.log`).
- Analyzer is stdlib-only and path-allowlists inputs under `tmp/reports/nginx/` and
  block rules under `docker/nginx/conf.d/`.

### Performance Metrics
```nginx
# Add to nginx.conf for metrics
location /nginx_status {
    stub_status on;
    access_log off;
    allow 127.0.0.1;
    deny all;
}
```

### Health Checks
```bash
# Nginx health
curl http://localhost/health

# Backend health (through nginx)
curl http://localhost/api/v1/health

# Direct backend health
docker-compose exec backend curl http://localhost:4000/health
```

---

## Summary

### Services Access Matrix

| Service | Direct Access | Through Nginx | Production |
|---------|---------------|---------------|------------|
| **Frontend** | ❌ No | ✅ http://localhost/ | ✅ https://domain.com/ |
| **Backend** | ❌ No | ✅ http://localhost/api/v1 | ✅ https://domain.com/api/v1 |
| **Swagger** | ❌ No | ✅ http://localhost/api/docs | ✅ https://domain.com/api/docs |
| **Postgres** | ⚠️ Dev only (5432) | ❌ No | ❌ Internal only |
| **Redis** | ⚠️ Dev only (6379) | ❌ No | ❌ Internal only |
| **Python** | ❌ No | ❌ No | ❌ Internal only |

### Port Summary

| Port | Service | Access |
|------|---------|--------|
| **80** | Nginx HTTP | Public |
| **443** | Nginx HTTPS | Public (production) |
| 4000 | Backend | Internal only |
| 80 | Frontend | Internal only |
| 5432 | PostgreSQL | Internal (or dev) |
| 6379 | Redis | Internal (or dev) |

---

**Nginx is the ONLY entry point to your application!**

All external requests → Nginx → Backend/Frontend (internal)

This provides security, scalability, and flexibility.
