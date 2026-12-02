# ---- StudyPlanner backend (Node.js + Express) ----

# Base image: small official Node 22 image based on Alpine Linux
FROM node:22-alpine

# Environment setup (no secrets here - DB password / JWT secret are passed at run time)
# APP_VERSION is baked into the image so a rolling update shows the new version:
#   docker build --build-arg APP_VERSION=v2.0 -t <user>/studyplanner-backend:v2.0 .
ARG APP_VERSION=v1.0
ENV NODE_ENV=production \
    PORT=5000 \
    APP_VERSION=$APP_VERSION

# Working directory inside the container
WORKDIR /app

# Copy only the dependency files first so this layer is cached
COPY package*.json ./

# Install production dependencies only
RUN npm ci --omit=dev && npm cache clean --force

# Copy the application source code
COPY . .

# Do not run as root: the node image already has a "node" user
RUN chown -R node:node /app
USER node

# Port the API listens on
EXPOSE 5000

# Docker marks the container unhealthy if /api/health stops answering
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/api/health || exit 1

# Startup command
CMD ["node", "server.js"]
