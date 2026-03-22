# Waiting List

Microservice for managing the platform's waiting list and user registration interests.

## Prerequisites

- **Node.js**: v18 or later
- **Docker**: For running backing services

## Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Environment Configuration**:
   Copy the example environment file and update it with your settings:
   ```bash
   cp .env.example .env
   ```

## Development Workflow

To start the service in development mode with hot-reloading:
```bash
npm run dev
```

## Database Testing

For local development, you should use the infrastructure repository to start the required database instances.
Navigate to the `hodiritto-infrastructure` directory and run:
```bash
make up-db
```
This will start MongoDB and other required backing services.
