#!/bin/sh
# [X64] Deploys the latest main from GitHub (the work is on restructure/app-website; main changes only through a
# pull request the owner reviews, so only that reaches the server; LEGENDS_BRANCH for another), run on the server itself, so a phone is enough: hPanel → VPS → Web console,
#   legends-deploy
# Installed as legends-deploy by deploy.sh. The server reads the private repository with its own read-only deploy key
# (~/.ssh/legends_github, its public half in GitHub → Settings → Deploy keys), then runs deploy.sh on itself
# (LEGENDS_HOST=local, no SSH), so the checks are the same as Deploy-GLM.cmd's (no live match, the disk).
set -e
KEY="$HOME/.ssh/legends_github"
[ -f "$KEY" ] || {
  ssh-keygen -q -t ed25519 -N "" -C "glm-server-deploy" -f "$KEY"
  echo "Made a key. Add this line in GitHub → Settings → Deploy keys (read only), then run legends-deploy again:"
  cat "$KEY.pub"; exit 1; }
export GIT_SSH_COMMAND="ssh -i $KEY -o StrictHostKeyChecking=accept-new"
BRANCH="${LEGENDS_BRANCH:-main}"
cd /opt/legends
[ -d repo ] || git clone -q --depth 1 --filter=blob:none git@github.com:smssdev/Legends.git repo
cd repo && git fetch -q --depth 1 origin "$BRANCH" && git checkout -q -f -B "$BRANCH" FETCH_HEAD
echo "Deploying $BRANCH: $(git log --oneline -1)"
# exec: deploy.sh reinstalls this file, and sh must not read on in a file being replaced.
LEGENDS_HOST=local exec sh backend/deploy/vps/deploy.sh
