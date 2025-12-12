# Barcode Label Printer - Makefile
# Usage: make [command]

.PHONY: help up down stop restart build clean logs shell-frontend shell-server status

# Default target
help:
	@echo "Barcode Label Printer - Docker Commands"
	@echo "========================================"
	@echo ""
	@echo "Development (with hot-reload):"
	@echo "  make up          - Start dev services (hot-reload enabled)"
	@echo "  make down        - Stop and remove containers"
	@echo "  make restart     - Restart all services"
	@echo "  make logs        - View logs (follow mode)"
	@echo ""
	@echo "Production:"
	@echo "  make prod        - Start production services"
	@echo "  make prod-down   - Stop production services"
	@echo ""
	@echo "Maintenance:"
	@echo "  make build       - Build/rebuild images"
	@echo "  make clean       - Remove everything"
	@echo "  make status      - Show container status"
	@echo ""
	@echo "URLs:"
	@echo "  Frontend:     http://localhost:5173"
	@echo "  Print Server: http://localhost:5001"

# Start services
up:
	docker-compose up -d
	@echo "✅ Services started!"
	@echo "   Frontend: http://localhost:5173"
	@echo "   API:      http://localhost:5001"

# Start with build
up-build:
	docker-compose up -d --build
	@echo "✅ Services built and started!"

# Production: Start with optimized builds
prod:
	docker-compose -f docker-compose.prod.yml up -d --build
	@echo "✅ Production services started!"

# Production: Stop
prod-down:
	docker-compose -f docker-compose.prod.yml down
	@echo "✅ Production services stopped"

# Stop and remove containers
down:
	docker-compose down
	@echo "✅ Services stopped and removed"

# Stop containers (keep them)
stop:
	docker-compose stop
	@echo "✅ Services stopped"

# Restart services
restart:
	docker-compose restart
	@echo "✅ Services restarted"

# Build/rebuild images
build:
	docker-compose build
	@echo "✅ Images built"

# Build without cache
build-fresh:
	docker-compose build --no-cache
	@echo "✅ Images rebuilt from scratch"

# Clean everything
clean:
	docker-compose down -v --rmi all --remove-orphans
	@rm -rf output/*
	@echo "✅ Cleaned: containers, images, volumes, and output files"

# Clean just containers and images (keep volumes)
clean-soft:
	docker-compose down --rmi all
	@echo "✅ Cleaned: containers and images"

# View all logs
logs:
	docker-compose logs -f

# View frontend logs
logs-f:
	docker-compose logs -f frontend

# View print-server logs
logs-s:
	docker-compose logs -f print-server

# Shell into frontend container
shell-f:
	docker-compose exec frontend sh

# Shell into print-server container
shell-s:
	docker-compose exec print-server bash

# Show status
status:
	@echo "Container Status:"
	@docker-compose ps
	@echo ""
	@echo "Images:"
	@docker images | grep -E "thales|frontend|print-server" || echo "No matching images"

# Development: run frontend locally (for hot reload)
dev-frontend:
	cd frontend && npm install && npm run dev

# Development: run print-server locally
dev-server:
	cd print-server && pip install -r requirements.txt && python print_server.py

# Run both in dev mode (requires 2 terminals or use &)
dev:
	@echo "Run these in separate terminals:"
	@echo "  make dev-server"
	@echo "  make dev-frontend"

# Build ALL-IN-ONE executable (React + Print Server bundled)
bundle-all:
	@echo "🔨 Building All-in-One Barcode Label App..."
	@echo ""
	@echo "Step 1: Building React frontend..."
	cd frontend && npm install && npm run build
	@echo ""
	@echo "Step 2: Copying frontend to print-server/static..."
	rm -rf print-server/static
	cp -r frontend/dist print-server/static
	cp frontend/public/logo.png print-server/static/ 2>/dev/null || true
	@echo ""
	@echo "Step 3: Building Python executable..."
	rm -rf print-server/build print-server/dist print-server/*.spec
	cd print-server && pip install -r requirements.txt && \
		pyinstaller --onefile --name BarcodeLabelApp \
		--add-data "static:static" \
		--add-data "logo.png:." \
		--exclude-module numpy \
		--exclude-module scipy \
		--exclude-module pandas \
		--exclude-module matplotlib \
		--hidden-import PIL._tkinter_finder \
		print_server.py
	@echo ""
	@echo "✅ SUCCESS! All-in-one app created:"
	@echo "   print-server/dist/BarcodeLabelApp"
	@echo ""
	@echo "📦 Distribution: Just give customers this ONE file!"
	@echo "   They double-click → Browser opens → Ready to print!"

# Build frontend for production hosting
build-frontend:
	cd frontend && npm install && npm run build
	@echo "✅ Frontend built: frontend/dist/"
	@echo "   Upload this folder to Vercel, Netlify, or any static host"

# Build Electron desktop app
electron-app:
	@echo "Building Electron desktop app..."
	cd frontend && npm install && npm run electron:build
	@echo "✅ Desktop app created in: frontend/dist-electron/"

# Build desktop app for Mac
electron-mac:
	cd frontend && npm install && npm run dist:mac
	@echo "✅ Mac app created in: frontend/dist-electron/"

# Build desktop app for Windows (run on Windows)
electron-win:
	cd frontend && npm install && npm run dist:win
	@echo "✅ Windows installer created in: frontend/dist-electron/"

