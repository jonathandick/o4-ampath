# The site of the AMPATH demonstration, built inside Docker by ./start.
#
# Stage "build" holds Node, the pinned foundation and the forms engine with their packages, the
# site's packages, and the built site. ./start also uses it to load the made-up data. Stage 2 is
# a web server that holds the built site and nothing else.
#
# `extra_ca` is optional: a network that inspects HTTPS can hand in its certificate from
# outside with `--secret id=extra_ca,src=<file>`. Nothing about such a network is kept here.
FROM node:22.23.5-alpine3.24@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS build
ENV IBM_TELEMETRY_DISABLED=true
WORKDIR /src

# 1. The site's own packages: O3's framework and modules at exact versions. First, and from
#    the two files that say what to install, so Docker reuses it until one of them changes.
COPY site/package.json site/package-lock.json site/
RUN --mount=type=secret,id=extra_ca \
    if [ -s /run/secrets/extra_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca; fi; \
    cd site && npm ci --ignore-scripts --no-audit --no-fund

# 2. The pinned foundation and its packages: the build tool.
COPY foundation/ foundation/
RUN --mount=type=secret,id=extra_ca \
    if [ -s /run/secrets/extra_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca; fi; \
    cd foundation && npm ci --no-audit --no-fund

# 2a. The forms engine of this repository, and its packages: what the site's forms are made from,
#     what loads the made-up data and what says why a form is refused.
COPY engine/package.json engine/package-lock.json engine/tsconfig.base.json engine/
COPY engine/packages/ engine/packages/
COPY engine/harness/ engine/harness/
COPY engine/sites/forms-checks/o4-form/forms/ engine/sites/forms-checks/o4-form/forms/
# The forms the count records as failing: the "What this is" page reads it.
COPY engine/e2e/forms-count/failing.json engine/e2e/forms-count/
RUN --mount=type=secret,id=extra_ca \
    if [ -s /run/secrets/extra_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca; fi; \
    cd engine && npm ci --ignore-scripts --no-audit --no-fund

# 2b. The stand-in's own packages (etl-stand-in/README.md), from its lock file. It runs on this
#     image as its own service; nothing of it goes into the built site.
COPY etl-stand-in/package.json etl-stand-in/package-lock.json etl-stand-in/
RUN --mount=type=secret,id=extra_ca \
    if [ -s /run/secrets/extra_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca; fi; \
    cd etl-stand-in && npm ci --ignore-scripts --omit=dev --no-audit --no-fund

# 3. The distribution's own files, and the build.
COPY etl-stand-in/ etl-stand-in/
COPY site/ site/
COPY forms/ forms/
COPY modules/ modules/
COPY test-backend/ test-backend/
RUN node modules/form/scripts/prepare.mjs \
 && node site/held.mjs \
 && node engine/packages/forms-ui/scripts/bundle.mjs modules/form/src \
 && node foundation/packages/assemble/bin/o4-assemble.js build --site site \
 && node site/pages/build.mjs \
 && date -u '+%Y-%m-%d %H:%M:%S UTC' > /built-at

FROM nginx:1.30.8-alpine3.24@sha256:8eb04fe3b385090e9aa02961f77398ad09b6bf33ab07f6669a5bb7acce22c0d3
COPY site/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/site/dist /usr/share/nginx/html/openmrs/spa
COPY --from=build /built-at /built-at
ARG O4_AMPATH_COMMIT=unknown
ARG O4_AMPATH_FOUNDATION=unknown
ARG O4_AMPATH_UNCOMMITTED=unknown
ARG O4_AMPATH_FINGERPRINT=unknown
LABEL o4-ampath.commit=$O4_AMPATH_COMMIT o4-ampath.foundation=$O4_AMPATH_FOUNDATION o4-ampath.uncommitted=$O4_AMPATH_UNCOMMITTED o4-ampath.fingerprint=$O4_AMPATH_FINGERPRINT
RUN built="$(cat /built-at)" && \
    sed -i "s/@O4_COMMIT@/$O4_AMPATH_COMMIT/; s/@O4_FOUNDATION@/$O4_AMPATH_FOUNDATION/; s/@O4_BUILT@/$built/" /usr/share/nginx/html/openmrs/spa/what-this-is.html && { \
      echo "AMPATH demonstration on O4. Made-up data. Not run by AMPATH. Not for patient care."; \
      echo "Commit: $O4_AMPATH_COMMIT"; \
      echo "Foundation: $O4_AMPATH_FOUNDATION"; \
      echo "Uncommitted changes: $O4_AMPATH_UNCOMMITTED"; \
      echo "Built: $built"; \
    } > /usr/share/nginx/html/o4-version
