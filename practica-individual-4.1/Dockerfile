# syntax=docker/dockerfile:1
# Use the same PHP version as the NexoCommerce backend.
FROM php:8.5-cli-bookworm AS base

# Install extensions used by the API, with no compiler cache in the image.
RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq-dev libicu-dev libzip-dev unzip \
    && docker-php-ext-install -j"$(nproc)" pdo_pgsql pgsql intl zip bcmath \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Resolve production dependencies from composer.lock on the same PHP platform.
FROM base AS build
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction

# Copy the API sources. The backend .dockerignore excludes env files and credentials.
COPY artisan ./
COPY app app
COPY bootstrap bootstrap
COPY config config
COPY database database
COPY public public
COPY routes routes
RUN composer dump-autoload --optimize --classmap-authoritative --no-dev --no-scripts --no-interaction

# The runtime image needs the API and vendor, without the Composer binary.
FROM base AS runtime
COPY --from=build /app /app
RUN mkdir -p storage/app storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache

# Docker provides environment variables at runtime with --env-file.
# Artisan serves this lab on port 8000 inside each isolated container.
USER www-data
EXPOSE 8000
CMD ["php", "artisan", "serve", "--host=0.0.0.0", "--port=8000"]
