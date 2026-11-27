FROM node:20-alpine

WORKDIR /app

# Copy manifests and install production dependencies without heavy optional FFmpeg binaries
COPY package*.json ./
RUN npm ci --omit=dev --omit=optional && npm cache clean --force

# Copy application source
COPY . .

# Runtime tuning for 256 MB RAM free container tier
ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=192"

EXPOSE 5000

CMD ["node", "src/index.js"]
