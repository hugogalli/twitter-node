FROM node:22-bookworm-slim

WORKDIR /app
CMD sh -c "node -v && npm -v && tail -f /dev/null"