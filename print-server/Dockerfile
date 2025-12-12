FROM python:3.11-slim

WORKDIR /app

# Install CUPS client for printing (includes lpr)
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
        cups-client \
        cups-bsd \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
RUN mkdir -p output_labels

EXPOSE 5001

# Use Flask debug mode for auto-reload
CMD ["python", "-u", "print_server.py"]
