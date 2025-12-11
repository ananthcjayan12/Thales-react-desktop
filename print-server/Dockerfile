FROM python:3.11-slim

WORKDIR /app

# Install CUPS client for printing
RUN apt-get update && apt-get install -y cups-client && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
RUN mkdir -p output_labels

EXPOSE 5001

CMD ["python", "print_server.py"]
