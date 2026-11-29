FROM eclipse-temurin:27-jdk AS build
WORKDIR /app

COPY banking-app/mvnw .
COPY banking-app/.mvn .mvn
COPY banking-app/pom.xml .
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

COPY banking-app/src src
RUN ./mvnw clean package -DskipTests

FROM eclipse-temurin:27-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8081
ENTRYPOINT ["java", "-jar", "app.jar"]