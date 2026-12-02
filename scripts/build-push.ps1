# Build both images with a version tag and push them to Docker Hub.
#   .\scripts\build-push.ps1              -> builds and pushes v1.0
#   .\scripts\build-push.ps1 -Tag v2.0    -> builds and pushes v2.0 (used for the rolling update)
# Run "docker login" once before.
param(
    [string]$Tag = "v1.0",
    [string]$User = "alirh12"
)
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

foreach ($c in @("backend", "frontend")) {
    $img = "$User/studyplanner-${c}"
    Write-Host "==> building ${img}:$Tag" -ForegroundColor Cyan
    docker build --build-arg APP_VERSION=$Tag -t "${img}:$Tag" -t "${img}:latest" "./$c"
    if ($LASTEXITCODE -ne 0) { throw "build of $c failed" }

    Write-Host "==> pushing ${img}:$Tag" -ForegroundColor Cyan
    docker push "${img}:$Tag"
    docker push "${img}:latest"
    if ($LASTEXITCODE -ne 0) { throw "push of $c failed (did you run docker login?)" }
}

docker images "$User/studyplanner-*"
