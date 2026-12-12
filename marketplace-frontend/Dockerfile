FROM node:24-alpine AS react
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
FROM golang:1.27.4-alpine AS server
WORKDIR /src
COPY go.mod ./
COPY server/main.go ./server/main.go
COPY --from=react /app/dist ./server/dist
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/frontend ./server
FROM scratch
COPY --from=server /out/frontend /frontend
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/frontend"]
