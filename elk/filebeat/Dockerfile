FROM docker.elastic.co/beats/filebeat:8.12.0

USER root
WORKDIR /usr/share/filebeat/data

COPY filebeat.yml .

RUN chmod 644 filebeat.yml && chown root:root filebeat.yml

ENTRYPOINT ["/usr/share/filebeat/filebeat", "-e", "-c", "/usr/share/filebeat/data/filebeat.yml"]
