FROM node:24.6.0-alpine

WORKDIR /app/akeray

COPY package*.json .

RUN npm install

COPY . .

EXPOSE 3021

CMD ["npm", "run", "dev"]