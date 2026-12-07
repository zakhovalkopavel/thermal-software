# Scanner / malware probe blocks — include BEFORE app-locations.inc.
# return 444 → closed with no body; logged to /var/log/nginx/blocked.log
# (see docker/nginx/nginx.conf map $status / access_log if=).
#
# Do NOT block: /api /assets /brand /processes /materials /info /about
#               /overview /source-extractor /health /favicon.ico /vite.svg
#               /.well-known/acme-challenge

# ---------------------------------------------------------------------------
# CMS / framework / admin scanner folders
# ---------------------------------------------------------------------------
location ^~ /wp-admin { return 444; }
location ^~ /wp-content { return 444; }
location ^~ /wp-includes { return 444; }
location ^~ /wp-json { return 444; }
location = /wp-login.php { return 444; }
location = /xmlrpc.php { return 444; }
location = /wordpress { return 444; }
location ^~ /wordpress/ { return 444; }

location ^~ /phpmyadmin { return 444; }
location ^~ /pma { return 444; }
location ^~ /adminer { return 444; }
location ^~ /cgi-bin { return 444; }
location ^~ /boaform { return 444; }
location ^~ /vendor/phpunit { return 444; }
location ^~ /laravel { return 444; }
location ^~ /actuator { return 444; }
location ^~ /jenkins { return 444; }
location ^~ /solr { return 444; }
location ^~ /manager/html { return 444; }
location ^~ /telescope { return 444; }
location ^~ /debug/default { return 444; }

# Path-traversal / filesystem probes (Vite @fs, absolute host paths)
location ^~ /@fs { return 444; }
location ^~ /@fs.. { return 444; }
location ^~ /@id { return 444; }
location ^~ /root { return 444; }
location ^~ /home { return 444; }
location ^~ /var/ { return 444; }
location ^~ /etc/ { return 444; }
location ^~ /proc/ { return 444; }
location ^~ /tmp/ { return 444; }
location ^~ /opt/ { return 444; }

# Dot-directories scanners love (keep ACME working via exception below)
location ^~ /.git { return 444; }
location ^~ /.svn { return 444; }
location ^~ /.hg { return 444; }
location ^~ /.aws { return 444; }
location ^~ /.azure { return 444; }
location ^~ /.ssh { return 444; }
location ^~ /.docker { return 444; }
location ^~ /.kube { return 444; }
location ^~ /.config { return 444; }
location ^~ /.github { return 444; }
location ^~ /.circleci { return 444; }
location ^~ /.vscode { return 444; }
location ^~ /.idea { return 444; }
location ^~ /.terraform { return 444; }
location ^~ /.streamlit { return 444; }
location ^~ /.gcloud { return 444; }
location ^~ /.gcp { return 444; }
location ^~ /.npm { return 444; }
location ^~ /.composer { return 444; }
location ^~ /.jenkins { return 444; }
location ^~ /.vite { return 444; }

# Env / secret files at site root (prefix covers .env, .env.local, .env.bak, …)
location ^~ /.env { return 444; }
location = /.dockerenv { return 444; }
location = /.htaccess { return 444; }
location = /.htpasswd { return 444; }
location = /.DS_Store { return 444; }
location = /.bashrc { return 444; }
location = /.bash_history { return 444; }
location = /.zshrc { return 444; }
location = /.zsh_history { return 444; }
location = /.profile { return 444; }
location = /.netrc { return 444; }
location = /.npmrc { return 444; }
location = /.pypirc { return 444; }
location = /.git-credentials { return 444; }

# ---------------------------------------------------------------------------
# Unusual / non-app file types anywhere (this stack serves no PHP/ASP/SQL/…)
# Safe for thermosolver: static assets are .js .css .map images fonts only.
# ---------------------------------------------------------------------------
location ~* \.(?:php\d*|phtml|phar|asp|aspx|ashx|asmx|jsp|jspx|cgi|pl|py|rb|exe|dll|bat|cmd|com|msi|scr)$ {
    return 444;
}

# Backups, dumps, secrets, editor junk
location ~* \.(?:sql|bak|old|orig|save|swp|swo|dist|tmp|temp|dump|db|sqlite|sqlite3)$ {
    return 444;
}
location ~* \.(?:php~|env~|bak~|old~)$ {
    return 444;
}

# Config-ish extensions scanners probe (not used as public static here)
location ~* \.(?:ini|conf|cfg|config|yml|yaml|toml|env|envrc|htaccess|htpasswd)$ {
    return 444;
}

# Credential / key material filenames
location ~* (?:^|/)(?:id_rsa|id_dsa|id_ecdsa|id_ed25519|authorized_keys|known_hosts|\.pem|\.key|\.p12|\.pfx)(?:$|\.) {
    return 444;
}
location ~* (?:credentials|secrets?|service-account|accessTokens|aws\.yml|wp-config)[^/]*$ {
    return 444;
}

# Path traversal in the request URI (../ or ..\ — four backslashes → one literal \ in PCRE)
location ~* \.\.[/\\\\] {
    return 444;
}

# Encoded traversal / null-byte style probes
location ~* (\.\.%2[fF]|\.\.%5[cC]|%00) {
    return 444;
}

# ---------------------------------------------------------------------------
# Previously uncovered (from uncovered-paths.tsv vs this log)
# ---------------------------------------------------------------------------

# Nested env / git / secrets (not only at site root)
location ~* /\.env {
    return 444;
}
location ~* /\.git {
    return 444;
}
location ~* /\.ssh {
    return 444;
}

# Apache / info / package manifests
location = /server-status { return 444; }
location = /server-info { return 444; }
location = /phpinfo { return 444; }
location = /package.json { return 444; }
location = /composer.json { return 444; }
location = /Jenkinsfile { return 444; }
location = /wlwmanifest.xml { return 444; }
location = /shell { return 444; }
location = /passwd { return 444; }

# Framework / cloud / mail probes
location ^~ /_nuxt { return 444; }
location ^~ /_profiler { return 444; }
location ^~ /storage/logs { return 444; }
location ^~ /node_modules { return 444; }
location ^~ /autodiscover { return 444; }
location ^~ /ecp/ { return 444; }
location ^~ /realms/ { return 444; }

# Dotfiles missed by earlier exact list
location = /.s3cfg { return 444; }
location = /.linode-cli { return 444; }
location = /.shodan { return 444; }
location = /.flaskenv { return 444; }
location = /.sftp.json { return 444; }
location = /.my.cnf { return 444; }
location = /.ftpconfig { return 444; }
location = /.ftp-config.json { return 444; }
location ^~ /.filezilla { return 444; }
location ^~ /.oci { return 444; }

# Archives / dumps often scanned at root
location ~* \.(?:zip|tar|tgz|gz|7z|rar)$ {
    return 444;
}

# Vite RCE-style @id injection under arbitrary first segment
location ~* /@id/ {
    return 444;
}

# Environ / proc probes even after nginx normalizes ../
location ~* proc/self/environ {
    return 444;
}
location ~* /etc/passwd {
    return 444;
}

# App-tree secret probes
location ^~ /app/ {
    return 444;
}
location ^~ /public/ {
    return 444;
}
location ^~ /uploads/ {
    return 444;
}
location ^~ /files/ {
    return 444;
}
location ^~ /media/ {
    return 444;
}
location ^~ /static/ {
    return 444;
}

# ---------------------------------------------------------------------------
# Residual uncovered-paths.tsv (final leftover probes from this log)
# ---------------------------------------------------------------------------

# Any root-level dotfile (/.boto, /.censys, /.fofa, /.action, …)
# Does not match /.well-known/... (extra path segment).
location ~ ^/\.[^/]+$ {
    return 444;
}

# Nested VCS + package manifests anywhere
location ~* /\.svn {
    return 444;
}
location ~* /package\.json$ {
    return 444;
}
location ~* \.env\.json$ {
    return 444;
}
location ~* /credentials/ {
    return 444;
}
location ~* \.key$ {
    return 444;
}

# .well-known probes (keep ACME challenge working)
location = /.well-known/apple-app-site-association { return 444; }
location = /.well-known/jwks.json { return 444; }

# Auth / mail / IoT leftovers
location ^~ /auth/realms { return 444; }
location ^~ /owa/ { return 444; }
location = /portal/redlion { return 444; }
location ^~ /ztp/ { return 444; }
location ~* /cgi-bin {
    return 444;
}

# Common fake app-tree prefixes used by scanners
location ^~ /backend/ { return 444; }
location ^~ /frontend/ { return 444; }
location ^~ /server/ { return 444; }
location ^~ /blog/ { return 444; }
location ^~ /dev/ { return 444; }
location ^~ /old/ { return 444; }
location ^~ /site/ { return 444; }
location ^~ /staging/ { return 444; }
location ^~ /web/ { return 444; }
location ^~ /www/ { return 444; }
location ^~ /config/ { return 444; }

# Analysis helpers (scratch): tmp/analyze-nginx-access.py,
# tmp/reports/nginx/uncovered-paths.tsv
