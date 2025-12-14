# Comment: Alpine-based image for small footprint in production
FROM node:18-alpine

ENV NODE_ENV=production

WORKDIR /app

# Install only production deps
COPY package.json ./
RUN npm ci --only=production || npm install --only=production

# Copy application source
COPY . .

# Use non-root user for security
RUN adduser -D appuser && chown -R appuser:appuser /app
USER appuser

EXPOSE 3000

CMD ["node", "server.js"]
