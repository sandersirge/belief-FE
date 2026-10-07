#!/bin/sh
set -eu

: "${SSH_PRIVATE_KEY_B64:?Set the protected, masked SSH_PRIVATE_KEY_B64 variable}"
: "${SSH_KNOWN_HOSTS:?Set SSH_KNOWN_HOSTS as a GitLab file variable}"
: "${SSH_DEPLOY_USER:?Set SSH_DEPLOY_USER to the provisioned VM deploy user}"
: "${CI_PIPELINE_ID:?Missing pipeline ID}"
: "${CI_JOB_ID:?Missing job ID}"
: "${CI_COMMIT_SHA:?Missing commit SHA}"

case "$SSH_DEPLOY_USER" in
  ''|-*|*[!a-zA-Z0-9_-]*) echo "Invalid SSH_DEPLOY_USER" >&2; exit 1 ;;
esac
case "$CI_JOB_ID" in
  ''|*[!0-9]*) echo "Invalid CI_JOB_ID" >&2; exit 1 ;;
esac
case "$CI_PIPELINE_ID" in
  ''|*[!0-9]*) echo "Invalid CI_PIPELINE_ID" >&2; exit 1 ;;
esac
case "$CI_COMMIT_SHA" in
  ''|*[!0-9a-f]*) echo "Invalid CI_COMMIT_SHA" >&2; exit 1 ;;
esac

test -s "$SSH_KNOWN_HOSTS"
test -f dist/FE/browser/index.html
umask 077
work=$(mktemp -d)
trap 'rm -f "$work/key" "$work/known_hosts" "$work/frontend.tar.gz"; rmdir "$work"' EXIT
printf '%s' "$SSH_PRIVATE_KEY_B64" | base64 -d > "$work/key"
test -s "$work/key"
cp "$SSH_KNOWN_HOSTS" "$work/known_hosts"
tar -czf "$work/frontend.tar.gz" -C dist/FE/browser .

target="${SSH_DEPLOY_USER}@belief-reddit-vm.cloud.ut.ee"
release="/var/www/belief-releases/${CI_PIPELINE_ID}-${CI_JOB_ID}-${CI_COMMIT_SHA}"

# Never replace an existing real directory: provisioning must prepare the symlink contract.
ssh -i "$work/key" -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o "UserKnownHostsFile=$work/known_hosts" "$target" sh -s -- "$release" <<'REMOTE'
set -eu
release=$1
test -d /var/www/belief-releases
test -w /var/www/belief-releases
if [ -e /var/www/belief ] && [ ! -L /var/www/belief ]; then
  echo "/var/www/belief must be a symlink, not an existing directory" >&2
  exit 1
fi
test ! -e "$release"
mkdir -m 755 "$release"
REMOTE

scp -i "$work/key" -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o "UserKnownHostsFile=$work/known_hosts" "$work/frontend.tar.gz" "$target:$release/frontend.tar.gz"

# Extract off-line, then atomically switch Nginx's document-root symlink.
ssh -i "$work/key" -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o "UserKnownHostsFile=$work/known_hosts" "$target" sh -s -- "$release" <<'REMOTE'
set -eu
release=$1
tar -xzf "$release/frontend.tar.gz" -C "$release"
rm "$release/frontend.tar.gz"
test -f "$release/index.html"
find "$release" -type d -exec chmod 755 {} \;
find "$release" -type f -exec chmod 644 {} \;
sudo -n /usr/local/sbin/belief-activate-frontend "$release"
REMOTE
