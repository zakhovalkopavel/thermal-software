# Docker Frontend - React SPA (vite-dev or static via entrypoint)
# Build context: ./frontend (compose.yml)
ARG NODE_VERSION
FROM node:${NODE_VERSION}

LABEL maintainer="Pavlo Zakhovalko"
LABEL version="2.0.0-dev"
LABEL description="React Frontend for Thermosolver (dev HMR or static preview)"

WORKDIR /app

COPY package*.json ./
COPY . .

RUN if [ -f package-lock.json ]; then \
      npm ci && npm cache clean --force; \
    elif [ -s package.json ] && [ "$(cat package.json | grep -c '\"dependencies\":{}')" -eq 0 ]; then \
      npm install && npm cache clean --force; \
    else \
      echo "Skipping npm install - run manually inside container"; \
    fi

ARG VITE_API_URL
ENV VITE_API_URL=${VITE_API_URL}

RUN chmod +x /app/scripts/docker-entrypoint.sh \
  && cp /app/scripts/docker-entrypoint.sh /entrypoint.sh

EXPOSE 5173

# With bind mounts, compose also mounts scripts/docker-entrypoint.sh → /entrypoint.sh.
ENTRYPOINT ["/entrypoint.sh"]
