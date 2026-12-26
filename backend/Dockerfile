FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate

# Run as the unprivileged "node" user instead of root
RUN chown -R node:node /app
USER node

EXPOSE 3000
CMD ["npm", "run", "dev"]
