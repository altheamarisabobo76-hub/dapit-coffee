# syntax=docker/dockerfile:1

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml ./
COPY src ./src
RUN mvn -B -q -DskipTests package

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

RUN groupadd -r dapit \
    && useradd -r -g dapit dapit \
    && mkdir -p /app/uploads/payment-proofs \
    && chown -R dapit:dapit /app

COPY --from=build /workspace/target/dapit-coffee-backend-1.0.0.jar app.jar

USER dapit
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
