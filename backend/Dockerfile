
# Use lightweight Node.js 22 image
FROM node:22-alpine

# Set application directory
WORKDIR /app

# Copy dependency manifests
COPY package*.json ./

# Install production dependencies only
RUN npm ci --omit=dev && npm cache clean --force

# Copy application source
COPY --chown=node:node . .

# Production environment
ENV NODE_ENV=production

# Application port
EXPOSE 5000

# Run as non-root user
USER node

# Start backend
CMD ["npm", "start"]
