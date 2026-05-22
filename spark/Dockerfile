FROM python:3.11-slim
RUN apt-get update && \
    apt-get install -y default-jdk procps && \
    rm -rf /var/lib/apt/lists/*
RUN pip install pyspark==3.5.0
WORKDIR /spark-job
