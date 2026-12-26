.PHONY: install dev-server dev-client check test test-e2e build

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

test-e2e: build
	cd client && bun run test:e2e

build:
	cd client && bun run build
	mkdir -p bin
	go build -o bin/listy ./cmd/listy
