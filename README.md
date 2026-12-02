# StudyPlanner on Kubernetes

![CI/CD](https://github.com/ali-rhayem/studyplanner-k8s/actions/workflows/ci-cd.yml/badge.svg)

A small web app for university students to keep track of their courses, assignments and deadlines,
deployed the way production apps are: containers, Kubernetes, Helm and a CI/CD pipeline.
Built for **AIDE 501 DevOps 26/27 – Assignment 3 (Deploying an Application with Kubernetes)**,
reusing the application from Assignments 1 and 2.

| Tier | Technology | Kubernetes object |
|------|------------|-------------------|
| Frontend | React 19 + Vite, served by Nginx (also proxies `/api`) | Deployment (3 replicas) + NodePort Service + Ingress |
| Backend | Node.js 22 + Express 5 REST API, JWT auth | Deployment (3 replicas) + ClusterIP Service |
| Database | MySQL 8.0 | StatefulSet + headless Service + PersistentVolumeClaim |
| Config | non-secret settings / passwords + JWT key | ConfigMap / Secret (as environment variables) |

## Architecture

```
            Browser
               │  http://studyplanner.local
               ▼
     Ingress (nginx on minikube / traefik on K3s)
               │
               ▼
   Service frontend (NodePort 30080) ──► frontend pods x3  (nginx + React build)
                                              │  /api/*  → BACKEND_URL (ConfigMap)
                                              ▼
   Service backend  (ClusterIP :5000) ──► backend pods x3  (Express API)
                                              │  DB_HOST=mysql (ConfigMap), DB_PASSWORD (Secret)
                                              ▼
   Service mysql    (headless :3306)  ──► mysql-0 (StatefulSet) ──► PVC mysql-pvc (1Gi)

   namespace: m2-project
```

## Repository structure

```
.
├── backend/                 Express API + Dockerfile
├── frontend/                React app + Dockerfile + nginx.conf.template
├── docker-compose.yml       local run with Docker Compose (part 2)
├── k8s/                     plain Kubernetes manifests (parts 4-8)
│   ├── 00-namespace.yaml    namespace m2-project
│   ├── 01-configmap.yaml
│   ├── 02-secret.yaml
│   ├── 03-mysql-pvc.yaml
│   ├── 04-mysql.yaml        StatefulSet
│   ├── 05-backend.yaml      Deployment
│   ├── 06-frontend.yaml     Deployment
│   ├── 07-services.yaml     mysql / backend / frontend Services
│   └── ingress/
│       ├── minikube.yaml    ingressClassName: nginx
│       └── k3s.yaml         ingressClassName: traefik  (part 9)
├── helm/myapp/              Helm chart (part 10)
├── .github/workflows/ci-cd.yml   GitHub Actions pipeline (part 11)
└── scripts/build-push.ps1   build + push both images with a version tag
```

## Quick start

**Docker Compose**

```powershell
copy .env.example .env          # edit passwords / JWT secret
docker compose up -d --build    # http://localhost:8080
```

**Kubernetes (minikube)**

```powershell
minikube start --driver=docker --cpus=2 --memory=4096
minikube addons enable ingress
kubectl apply -f k8s/
kubectl apply -f k8s/ingress/minikube.yaml
kubectl get pods -n m2-project -w
minikube service frontend -n m2-project      # or http://studyplanner.local with "minikube tunnel"
```

**Helm**

```powershell
helm upgrade --install studyplanner ./helm/myapp -n m2-helm --create-namespace
```

Demo account (created automatically): `demo@studyplanner.com` / `demo1234`

The home page shows the API version and **the name of the backend pod** that answered,
which makes scaling, self-healing and rolling updates visible in the browser.

## Images

| Image | Tags |
|-------|------|
| `alirh12/studyplanner-frontend` | `v1.0`, `v2.0`, `v1.<CI run>`, `latest` |
| `alirh12/studyplanner-backend`  | `v1.0`, `v2.0`, `v1.<CI run>`, `latest` |

The version is baked into each image at build time (`--build-arg APP_VERSION=v2.0`) and shown in the UI.

## Changes made to the Assignment 1/2 app for Kubernetes

- **nginx DNS resolver**: was hard-coded to Docker's `127.0.0.11`; now read from `/etc/resolv.conf`
  (`NGINX_ENTRYPOINT_LOCAL_RESOLVERS`), so the same image works in Docker and Kubernetes.
- **Database init lock**: with 3 backend replicas starting at once, all of them tried to create
  the demo user. A MySQL `GET_LOCK` now lets only one replica run the schema/seed step.
- **Version + pod name**: `/api/health` returns the pod's hostname; the version comes from the image.
- **Image names**: `alirh12/studyplanner-frontend` / `-backend` with version tags.

