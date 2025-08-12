# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Node.js/TypeScript web application called "format-instruction-hub" that uses Express.js as the web framework and TypeORM for database operations. The project appears to be in early development stages with basic dependencies configured but no source code implemented yet.

## Technology Stack

- **Runtime**: Node.js with TypeScript
- **Web Framework**: Express.js v5.1.0
- **Database ORM**: TypeORM v0.3.25
- **Database**: PostgreSQL (pg) and SQLite3 support
- **Validation**: class-validator and class-transformer
- **Security**: helmet, cors
- **File Upload**: multer
- **Testing**: Jest with supertest
- **Development**: nodemon for auto-restart

## Common Commands

Since this is a new project, standard npm commands apply:

```bash
# Install dependencies
npm install

# Start development server (when implemented)
npm run dev

# Run tests
npm test
# Note: Currently returns error "No test specified"

# Build the project (when build script is added)
npm run build
```

## Project Structure

```
format-instruction-hub/
├── src/           # Source code (currently empty)
├── config/        # Configuration files (currently empty) 
├── docs/          # Documentation with diagrams
│   ├── er.drawio
│   ├── use-case.drawio
│   └── use-case1.drawio
├── package.json
└── package-lock.json
```

## Development Setup

The project dependencies suggest this will be a REST API with:
- Database layer using TypeORM (supports both PostgreSQL and SQLite)
- Validation using class-validator and class-transformer decorators
- Security middleware (helmet, cors)
- File upload capabilities (multer)
- UUID generation support

## Key Dependencies

- **express**: Web framework for building the REST API
- **typeorm**: Database ORM for data persistence
- **class-validator & class-transformer**: For request/response validation and transformation
- **helmet**: Security middleware
- **cors**: Cross-origin resource sharing
- **multer**: Multipart form data handling (file uploads)
- **pg & sqlite3**: Database drivers
- **uuid**: Unique identifier generation

## Development Notes

- The project uses TypeScript but no tsconfig.json is currently present
- No build scripts are configured yet in package.json
- Jest is configured for testing but no test files exist
- The docs/ directory contains draw.io diagrams suggesting database and use case planning
- Both PostgreSQL and SQLite drivers are included, suggesting flexible database support

## Missing Configuration

When developing this project, you'll likely need to create:
- `tsconfig.json` for TypeScript configuration
- Database configuration files in the config/ directory
- Environment variables setup (.env file)
- Build and development scripts in package.json
- Initial source code structure in src/