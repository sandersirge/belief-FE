#!/bin/sh
# AI assistance: written by Sander Sirge with GitHub Copilot (Claude Opus 5.5, Dec 2026), after the BE repo's
# scripts/validate-helm.sh; reviewed and run by the developer. See README.md#ai-usage.
#
# Lints and validates the chart as rendered for staging and production: helm lint --strict, kubeconform
# against the Kubernetes JSON schemas, and pluto for apiVersions deprecated or removed in the cluster's
# Kubernetes version. Needs helm, kubeconform and pluto on the PATH (scripts/install-deploy-tools.sh) and
# KUBERNETES_VERSION. The rendered manifests are kept in rendered/ as job artifacts.
set -eu

chart=helm/belief-fe
out="${CI_PROJECT_DIR:-.}/rendered"
mkdir -p "$out"

for env in staging prod; do
  echo "== $env"
  helm lint "$chart" -f "$chart/values-$env.yaml" --set image.tag=validate --strict
  helm template belief-fe "$chart" -f "$chart/values-$env.yaml" --set image.tag=validate \
    --namespace "ns-belief-$env" >"$out/$env.yaml"
  kubeconform -strict -summary "$out/$env.yaml"
  pluto detect "$out/$env.yaml" --target-versions "k8s=${KUBERNETES_VERSION}" --output wide
done
