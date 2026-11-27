# syntax=docker/dockerfile:1

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# The public origin is written into the pages prerendered at build time:
# canonical URLs, the sitemap and the structured data. It is a build
# argument, not a runtime setting, and each environment gets its own image.
ARG AISLE_SITE_URL=https://aisle.example.com
ENV AISLE_SITE_URL=${AISLE_SITE_URL}

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
RUN npm run build

# The standalone output carries only the modules the server imports. The
# static assets sit beside it so the server can answer for them when no CDN
# is in front.
FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ARG AISLE_SITE_URL=https://aisle.example.com
# Kubernetes and Docker both set HOSTNAME to the pod or container name, and
# the standalone server would bind to that address alone.
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    AISLE_SITE_URL=${AISLE_SITE_URL} \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
EXPOSE 3000
CMD ["server.js"]
