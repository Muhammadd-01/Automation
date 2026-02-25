FROM node:18

# Install dependencies for Puppeteer/WhatsApp (Debian/Linux)
RUN apt-get update && apt-get install -y \
    libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 \
    libxkbcommon0 libxcomposite1 libxdamage1 libxext6 libxfixes3 \
    libxrandr2 libgbm1 libasound2 libpango-1.0-0 libcairo2 \
    fonts-liberation libappindicator3-1 xdg-utils --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy the server files specifically from the subfolder
COPY email_automation/server/package*.json ./
RUN npm install
COPY email_automation/server ./

# Hugging Face uses port 7860
ENV PORT=7860
EXPOSE 7860

CMD ["node", "index.js"]
