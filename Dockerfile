FROM eclipse-temurin:27-jre
WORKDIR /app
RUN mkdir /data && chown 10001:10001 /data
COPY target/home-workout.jar /app/workout.jar
USER 10001:10001
ENV WORKOUT_DB=/data/workout.db TZ=Europe/Warsaw
EXPOSE 8080
ENTRYPOINT ["java","-Xms24m","-Xmx192m","-XX:+UseSerialGC","-jar","/app/workout.jar"]
