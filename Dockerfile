# Bun installs the dependencies; Node runs the build.
# Keep the tag in step with packageManager in package.json.
FROM oven/bun:1.4.5 AS bun

# Stage 1: Build the application
FROM node:26 AS build-stage
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun

# Set the working directory in the container
WORKDIR /usr/src/app

# Copy package.json and bun.lock
COPY package.json bun.lock ./

# Install any necessary dependencies
RUN bun install --frozen-lockfile

# Copy the rest of your application's source code
COPY . .

# Build
RUN bun run build

# Stage 2: Serve the application
FROM nginx:alpine

# Copy the build output from the previous stage
COPY --from=build-stage /usr/src/app/dist /usr/share/nginx/html

# Copy custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80