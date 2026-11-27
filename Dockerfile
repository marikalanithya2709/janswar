FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY frontend/package*.json ./frontend/
RUN npm install --prefix frontend

COPY backend/package*.json ./backend/
RUN npm install --prefix backend

COPY . .

RUN npm run build --prefix frontend

EXPOSE 5000

CMD ["npm", "start"]
