# Enterprise-Grade Feature Flag SaaS

A highly performant, real-time Feature Flag SaaS designed to give engineering teams granular control over feature releases, canary deployments, and safe service rollouts. This project illustrates mid-level engineering design patterns, incorporating a read-through caching strategy, low-latency evaluation, and real-time state propagation over WebSockets.

---

## Table of Contents
- [Introduction](#introduction)
- [Why Feature Flags?](#why-feature-flags)
- [System Architecture](#system-architecture)
- [Key Features](#key-features)
- [Local Development Setup](#local-development-setup)
- [API Reference](#api-reference)
- [Tech Stack](#tech-stack)

---

## Introduction

A **Feature Flag Software-as-a-Service (SaaS)** enables development teams to toggle software features on or off dynamically without deploying new code. By decoupling code deployment from feature release, teams can de-risk production releases, run targeted A/B tests, and execute gradual rollouts.

This platform provides:
1. An **Admin Dashboard** to create projects, generate secure API keys, and manage environment-specific feature flag configurations.
2. A **Client API** to fetch active flags in sub-millisecond times, optimized by a distributed caching layer.
3. A **Real-Time Client Connection Hub** that uses persistent WebSocket connections to instantly broadcast flag state updates to active clients.

---

## Why Feature Flags?

For enterprise engineering teams, feature flags are critical infrastructure:
* **Safe Canary Rollouts:** Introduce features to a small subset of users (e.g., internal QA, then 1%, 10%, 50%, and finally 100%) to monitor system health and catch issues early.
* **Instant Kill Switches:** If a newly released feature causes memory leaks, CPU spikes, or database locks, flip a switch to deactivate it instantly without waiting for a hotfix build or CI/CD redeployment.
* **Trunk-Based Development:** Merging code changes to the `main` branch daily becomes safe when wrapped in a feature flag, avoiding long-lived, complex feature branches.

---

## System Architecture

The architecture is built for **resiliency**, **high read-throughput**, and **event-driven synchronization**. Below is a high-level overview of how the components interact:

```mermaid
graph TD
    Client[Client App / SDK] -->|1. Real-time Connection| WS[Socket.io WebSockets]
    Client -->|2. Pull Active Flags| API[Express API Gateway]
    
    API -->|3. Read-Through Cache Lookup| Redis[(Redis Cache)]
    Redis -->|Cache Miss| Mongo[(MongoDB Persistent Store)]
    API -->|Cache Fill / 60s TTL| Redis
    
    Admin[Admin Panel] -->|4. Toggle / Edit Flags| API
    API -->|5. DB Update| Mongo
    API -->|6. Cache Invalidation| Redis
    API -->|7. Socket Broadcast| WS
    WS -->|8. Push State Update| Client
```

### Architecture Breakdown

1. **API Gateway & Routing (Node.js & Express)**
   * Handles client-facing evaluation requests and admin dashboard operations.
   * Scopes flag querying to specific projects and environments (e.g., `production`, `staging`, `development`) using lightweight, index-based middleware.

2. **Persistent Storage (MongoDB & Mongoose)**
   * Serves as the single source of truth (SSOT).
   * Models `Projects` (holding custom environments and hashed API keys) and `FeatureFlags` (storing flag status, environment bindings, and target evaluation parameters).

3. **Sub-Millisecond Read Caching (Redis - Read-Through Pattern)**
   * Because feature flags are read frequently but updated infrequently, the platform implements a **Read-Through caching pattern**.
   * When a client requests flags, the system checks Redis using a dynamic key namespace: `flags:${projectId}:${environment}`.
   * **On Cache Hit:** Returns the flags in sub-milliseconds, bypassing database latency.
   * **On Cache Miss:** Fetches the flags from MongoDB, writes them to Redis with a 60-second Time-To-Live (TTL) to prevent stale cache drift, and returns them to the caller.

4. **Real-time Event Synchronization (Socket.io WebSockets)**
   * When an administrator toggles a flag state on the dashboard, the backend triggers two actions:
     1. **Cache Invalidation:** Immediately deletes the stale cache key (`flags:${projectId}:${environment}`) from Redis.
     2. **WebSocket Broadcast:** Leverages Socket.io rooms grouped by `projectId` to instantly push the updated flag status (`flag_updated`) to all active client instances. This eliminates polling overhead and keeps frontends updated within milliseconds of a toggle.

---

## Key Features

* **Secure API Key Validation:** Access is restricted using custom header-based authorization. Client APIs authenticate using `x-api-key` which scopes all evaluations strictly to their project context.
* **Low-Latency Read-Through Cache:** Leverages Redis key-value storage for high-concurrency flag retrieval.
* **Active Cache Invalidation:** Strict cache consistency is maintained by clearing Redis records on flag update, ensuring users never see stale configuration states.
* **Real-time WebSockets Integration:** Subscribes frontend clients to project-specific channels, allowing instant feature toggling without UI reloads or polling loops.
* **Multi-Environment Support:** Out-of-the-box support for distinct environments (e.g., Staging, Production) within the same project.

---

## Local Development Setup

To get this project running locally on your workstation, follow these steps.

### Prerequisites
* [Node.js](https://nodejs.org/) (v18+ recommended)
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) (for MongoDB and Redis)

---

### Step 1: Clone the Repository and Install Dependencies

```bash
# Clone the repository
git clone <your-repository-url>
cd feature-flag-saas

# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

---

### Step 2: Spin Up Infrastructure Containers

A `docker-compose.yml` file is provided to spin up MongoDB and Redis automatically without manual local installation.

```bash
# Start MongoDB and Redis in detached mode
docker-compose up -d
```

This launches:
* **MongoDB** mapping to host port `27017`
* **Redis** mapping to host port `6379`

---

### Step 3: Configure Environment Variables

Create a `.env` file in the root directory and specify the following configurations:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/feature_flag_db
REDIS_URL=redis://localhost:6379
JWT_SECRET=super_secret_jwt_key_12345
```

---

### Step 4: Run the Application

You will need two terminal sessions: one for the backend server and one for the frontend Vite development server.

#### Terminal 1: Start Backend Server
```bash
# From the root directory
npm run dev
```
The server will boot and connect to MongoDB and Redis. It listens on `http://localhost:3000`.

#### Terminal 2: Start Frontend Application
```bash
# From the root/frontend directory
npm run dev
```
The frontend Vite server will start, typically listening on `http://localhost:5173`.

---

## Verification & Testing Guide

Once both servers are running:
1. Open the **Admin Dashboard** (`http://localhost:5173/admin`).
2. Create a new project (e.g., "E-Commerce Store") and add environments (e.g., `production`, `staging`). Copy the generated **API Key** and **Project ID**.
3. Create a feature flag under your project (e.g., flag key `SHOW_NEW_HEADER`).
4. Navigate to the **Demo Playground** (`http://localhost:5173/demo`).
5. Input the API Key, Project ID, and target Environment to simulate a live client SDK.
6. Toggle the flag in the Admin Dashboard and observe the change reflect **instantly** in the Demo Playground without refreshing the page!

---

## API Reference

### Admin Endpoints
* **Create Project:** `POST /api/v1/admin/projects`
  * Body: `{ "name": "Project Name", "environments": ["production", "staging"] }`
* **Create Feature Flag:** `POST /api/v1/admin/flags`
  * Body: `{ "name": "Flag Name", "key": "FLAG_KEY", "projectId": "ID", "environment": "production" }`
* **Toggle Feature Flag:** `PATCH /api/v1/admin/flags/:id/toggle` (Supports `PATCH`, `PUT`, `POST`)
* **Get All Flags:** `GET /api/v1/admin/flags`

### Client Endpoints
* **Fetch Active Flags:** `GET /api/v1/client/flags?environment=production`
  * Header: `x-api-key: <your_api_key>`

---

## Tech Stack

* **Backend:** Node.js, Express, Socket.io, Mongoose/MongoDB, Redis client
* **Frontend:** React (v19), Vite, React Router, Socket.io-client, Axios
* **Infrastructure:** Docker, Docker Compose
