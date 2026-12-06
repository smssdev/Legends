#!/bin/sh
# [X115] A new server from nothing, from a phone (hPanel → VPS → Web console), as root, after its deploy key is in
# GitHub (the two lines in README 8.1). Safe to run again: each step is skipped when it is already done.
#   1. Docker, git and openssl.
#   2. The game's site in CloudPanel: a reverse proxy to the game (127.0.0.1:8000), its Let's Encrypt certificate, and
#      Reverb's /app and /apps (8080) as in deploy/vps/nginx-site.conf.
#   3. The first deploy (deploy.sh on the server itself): the secrets it makes, a clean database, the server's tools.
# The database starts empty (the owner's decision, 2026-11-29). Keys are added afterwards with legends-set.
set -e
DOMAIN=gamelegendmanager.online
REPO=/opt/legends/repo
[ "$(id -u)" = 0 ] || { echo "Run as root."; exit 1; }
[ -d "$REPO/.git" ] || { echo "Clone the repository into $REPO first (README 8.1)."; exit 1; }

echo "1/3 Docker"
export DEBIAN_FRONTEND=noninteractive
command -v git > /dev/null && command -v openssl > /dev/null || { apt-get update -qq && apt-get install -y -qq git openssl > /dev/null; }
if ! docker compose version > /dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh > /dev/null
fi
systemctl enable --now docker > /dev/null 2>&1 || true
docker compose version

echo "2/3 CloudPanel site"
VHOST=/etc/nginx/sites-enabled/$DOMAIN.conf
if command -v clpctl > /dev/null; then
  [ -f "$VHOST" ] || clpctl site:add:reverse-proxy --domainName="$DOMAIN" --reverseProxyUrl='http://127.0.0.1:8000' \
    --siteUser=legends --siteUserPassword="$(openssl rand -hex 16)"
  # The certificate for both names; CloudPanel keeps renewing it. A failure (DNS not yet there) does not stop the deploy.
  if openssl x509 -in "/etc/nginx/ssl-certificates/$DOMAIN.crt" -noout -issuer 2>/dev/null | grep -qi "let's encrypt"; then
    echo "The certificate is there."
  else
    clpctl lets-encrypt:install:certificate --domainName="$DOMAIN" --subjectAlternativeName="www.$DOMAIN" \
      || echo "The certificate failed: run the line again once the domain points here."
  fi
  grep -q "127.0.0.1:8000" "$VHOST" || echo "WARNING: the site in CloudPanel does not pass to 127.0.0.1:8000. Delete it in CloudPanel and run this again."
else
  echo "No CloudPanel (clpctl) on this server: set the site by hand from deploy/vps/nginx-site.conf."
fi
if [ -f "$VHOST" ] && ! grep -q "127.0.0.1:8080" "$VHOST"; then
  # Reverb's WebSocket before the game's own location, in the 443 server block (the first "location / {" after it).
  cp "$VHOST" "$VHOST.before-reverb"
  awk '
    /listen 443/ { in443 = 1 }
    in443 && !done && /^[ \t]*location \/ \{/ {
      print "  location ~ ^/apps?/ {"
      print "    proxy_pass http://127.0.0.1:8080;"
      print "    proxy_http_version 1.1;"
      print "    proxy_set_header Upgrade $http_upgrade;"
      print "    proxy_set_header Connection \"Upgrade\";"
      print "    proxy_set_header Host $host;"
      print "    proxy_read_timeout 120s;"
      print "  }"
      print ""
      done = 1
    }
    { print }' "$VHOST.before-reverb" > "$VHOST"
  if nginx -t > /dev/null 2>&1; then systemctl reload nginx; echo "Reverb's /app and /apps added to the site."
  else cp "$VHOST.before-reverb" "$VHOST"; echo "Could not add Reverb to the site (nginx -t failed): left as it was."; fi
fi

echo "3/3 The game"
cd "$REPO"
LEGENDS_HOST=local LEGENDS_FORCE=1 sh backend/deploy/vps/deploy.sh
echo
echo "Done. Check: curl -s https://$DOMAIN/api/v1/health"
echo "Then the keys, one at a time: legends-set OWNER_SOLIMAN_EMAIL, legends-set GMAIL_APP_PASSWORD, ..."
