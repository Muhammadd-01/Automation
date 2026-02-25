FROM node:18

# Install dependencies for Puppeteer/WhatsApp (Debian/Linux)
RUN apt-get update && apt-get install -y \
    libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 \
    libxkbcommon0 libxcomposite1 libxdamage1 libxext6 libxfixes3 \
    libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2 \
    fonts-liberation libappindicator3-1 xdg-utils --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

# Create app directory
WORKDIR /app

# Copy the entire repository content
COPY . .

# Move into the backend server directory
WORKDIR /app/email_automation/server

# Build app
RUN npm install

# Hugging Face uses port 7860
ENV PORT=7860
EXPOSE 7860

# Use node index.js directly since we are in the correct directory
CMD ["node", "index.js"]
