FROM node:lts AS development
WORKDIR /usr/app
COPY ./ ./
RUN npm install
RUN npm run build
ENV NODE_OPTIONS="--max-old-space-size=2048"
CMD [ "npm", "run", "start:dev" ]

FROM node:lts-slim AS build
WORKDIR /usr/app
COPY ./package*.json ./
COPY ./tsconfig*.json ./
COPY ./src ./src
COPY ./nest-cli.json ./nest-cli.json
RUN npm ci
RUN npm run build


FROM node:lts AS production
WORKDIR /usr/app
COPY --from=build /usr/app/dist ./
COPY --from=build /usr/app/prisma ./prisma
COPY --from=build /usr/app/node_modules ./node_modules
ENV NODE_OPTIONS="--max-old-space-size=2048"
CMD ["node", "main"]