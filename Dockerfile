# 1. Build the site. This step needs every tool.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN BUILD_FOR_DOCKER=1 npm run build

# 2. Keep only what the finished site needs.
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/public ./public
COPY --from=build /app/.next/static ./.next/static
# Next.js saves resized photos here.
RUN mkdir .next/cache && chown node .next/cache
# The site never needs the powers of an administrator.
USER node
EXPOSE 3000
CMD ["node", "server.js"]
