.PHONY: install dev-server dev-client check test build

install:
	cd client && bun install --frozen-lockfile

dev-server:
	go run ./cmd/listy

dev-client:
	cd client && bun run dev

check:
	go vet ./...
	cd client && bun run typecheck

test:
	go test ./...
	cd client && bun run test

build:
	cd client && bun run build
	mkdir -p bin
	go build -o bin/listy ./cmd/listy
