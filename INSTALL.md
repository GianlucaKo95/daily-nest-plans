# Installation Guide

This guide explains how to deploy the project using Docker Compose.

## Prerequisites

- Docker and Docker Compose installed on your system
- A GitHub account with permission to pull from GitHub Container Registry (GHCR)

## Step 1: Authenticate with GitHub Container Registry

Before pulling the Docker image, you need to authenticate with GHCR.

### Using a Personal Access Token (PAT)

1. Create a Personal Access Token on GitHub:
   - Go to [GitHub Settings > Developer settings > Personal access tokens](https://github.com/settings/tokens)
   - Click "Generate new token"
   - Select the `read:packages` scope
   - Copy the generated token

2. Log in to GHCR using Docker:
   ```bash
   echo YOUR_PAT | docker login ghcr.io -u YOUR_GITHUB_USERNAME --password-stdin
   ```
   Replace `YOUR_PAT` with your Personal Access Token and `YOUR_GITHUB_USERNAME` with your GitHub username.

### Using GitHub CLI

If you have GitHub CLI installed, you can authenticate more easily:

```bash
gh auth login
```

Then log in to GHCR:

```bash
gh auth token | docker login ghcr.io -u YOUR_GITHUB_USERNAME --password-stdin
```

## Step 2: Download the Docker Compose File

Download the `compose.yaml` file directly from the repository's main branch:

```bash
wget https://raw.githubusercontent.com/GianlucaKo95/daily-nest-plans/main/compose.yaml
```

Replace `YOUR_GITHUB_USERNAME` with the GitHub username of the repository owner (or organization name if it's an org repository).

## Step 3: Deploy the Application

Once you have authenticated and downloaded the compose file, start the application:

```bash
docker compose up -d
```

The application will be available at `http://localhost:8080`

## Docker Compose Configuration

The default `compose.yaml` includes:
- **Service**: Web application running inside a container
- **Port Mapping**: Container port 80 mapped to host port 8080
- **Restart Policy**: Automatic restart unless stopped manually

## Stopping the Application

To stop the running containers:

```bash
docker compose down
```

## Pulling Updates

To pull the latest version of the image:

```bash
docker compose pull
docker compose up -d
```

## Troubleshooting

### GHCR Authentication Issues

If you encounter authentication errors, ensure:
- Your Personal Access Token has the `read:packages` scope
- You are using the correct GitHub username
- Your token has not expired

### Image Not Found

If the image cannot be found:
- Verify that the image has been built and pushed to GHCR
- Check that you are using the correct repository name (ensure it's lowercase)
- Confirm your authentication is still valid

## Additional Configuration

For advanced configuration options (environment variables, volume mounts, etc.), edit the `compose.yaml` file according to your needs.
