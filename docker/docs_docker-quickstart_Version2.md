# Running Doccano with Docker

This guide explains how to run doccano using Docker and Docker Compose, including the steps needed to ensure export functionality.

## 1. Clone the Repository

```bash
git clone https://github.com/doccano/doccano.git
cd doccano
```

## 2. Build and Start the Containers

Copy `docker/.env.example` to `docker/.env` and set the database, broker, and admin credentials.

```bash
docker compose --env-file docker/.env -f docker/docker-compose.prod.yml up --build -d
```

This will start:
- The Django backend
- Nginx, which routes page requests to Django and serves the React assets
- The Celery worker (required for export)
- PostgreSQL, RabbitMQ, and Flower

## 3. Access the Web UI

Open <http://localhost/> and sign in with the admin credentials from `docker/.env`.

When upgrading an existing Compose deployment, update the `backend` and `frontend` images together. Django collects the React assets into the shared static volume on startup.

## 4. Use Doccano

- Log in with your superuser credentials.
- Create a project, import data, annotate, and export.

## 5. Stopping Doccano

To stop all services:
```bash
docker compose --env-file docker/.env -f docker/docker-compose.prod.yml down
```

---

## Troubleshooting

- **Export not working?**  
  The Celery worker must be running (it is included in the default Docker Compose setup).  
  If you see no exported file, check the logs of the `worker` service:
  ```bash
  docker compose --env-file docker/.env -f docker/docker-compose.prod.yml logs celery
  ```
- **Persistent data:**  
  By default, the database is stored in a Docker volume for persistence between runs.

---

## References

- [Django backend (source)](https://github.com/doccano/doccano/tree/master/backend)
- [Frontend (source)](https://github.com/doccano/doccano/tree/master/frontend-react)
- [Original README](../README.md)
