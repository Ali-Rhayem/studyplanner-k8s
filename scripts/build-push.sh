#!/usr/bin/env bash
# Build both images with a version tag and push them to Docker Hub.
#   ./scripts/build-push.sh            -> v1.0
#   ./scripts/build-push.sh v2.0       -> v2.0 (used for the rolling update)
# Run "docker login" once before.
set -euo pipefail
cd "$(dirname "$0")/.."

TAG="${1:-v1.0}"
USER_NAME="${DOCKERHUB_USER:-alirh12}"

for c in backend frontend; do
  img="$USER_NAME/studyplanner-$c"
  echo "==> building $img:$TAG"
  docker build --build-arg APP_VERSION="$TAG" -t "$img:$TAG" -t "$img:latest" "./$c"
  echo "==> pushing $img:$TAG"
  docker push "$img:$TAG"
  docker push "$img:latest"
done

docker images "$USER_NAME/studyplanner-*"
