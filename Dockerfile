# Builder stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# Runner stage
FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production

# Create a non-privileged user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=builder /app/node_modules ./node_modules
COPY src ./src

# Change ownership
RUN chown -R appuser:appgroup /app

# Use non-privileged user
USER appuser

EXPOSE 3000

CMD ["node", "src/server.js"]
