package com.kcn333.homeworkout.notification;

import com.kcn333.homeworkout.journal.JournalRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.*;
import java.time.temporal.ChronoUnit;

@Component
public class Reminder {
    private final JournalRepository journal;
    private final JdbcClient db;
    private final ObjectMapper json;
    private final String url;
    private final String token;
    private final HttpClient http = HttpClient.newHttpClient();

    public Reminder(JournalRepository journal, JdbcClient db, ObjectMapper json,
                    @Value("${ntfy.url:}") String url, @Value("${ntfy.token:}") String token) {
        this.journal = journal;
        this.db = db;
        this.json = json;
        this.url = url;
        this.token = token;
    }

    @Scheduled(fixedDelay = 30000)
    public void check() throws InterruptedException {
        if (url.isBlank()) return;
        var state = json.readTree(journal.current().document());
        if (!state.path("session").isNull()) return;
        var now = ZonedDateTime.now(ZoneId.of("Europe/Warsaw"));
        for (var plan : state.path("plans")) {
            if (!plan.path("id").equals(state.path("active")) || !plan.path("notify").asBoolean()) continue;
            var target = now.plusMinutes(plan.path("lead").asInt());
            var day = target.toLocalDate();
            if (!target.toLocalTime().truncatedTo(ChronoUnit.MINUTES).equals(LocalTime.parse(plan.path("time").asString()))) continue;
            if (!scheduled(plan, day) || contains(plan.path("done"), day)) continue;
            String key = plan.path("id").asString() + "/" + day;
            if (db.sql("SELECT 1 FROM reminders WHERE event=?").param(key).query(Integer.class).optional().isPresent()) continue;
            send(key, plan.path("time").asString());
        }
    }

    static boolean scheduled(JsonNode plan, LocalDate day) {
        if (contains(plan.path("added"), day)) return true;
        var start = LocalDate.parse(plan.path("start").asString());
        if (day.isBefore(start) || contains(plan.path("excluded"), day)) return false;
        var days = plan.path("days");
        if (days.isEmpty()) return ChronoUnit.DAYS.between(start,day) % plan.path("interval").asInt() == 0;
        for (var value : days) if (value.asInt() == day.getDayOfWeek().getValue()%7) return true;
        return false;
    }

    private static boolean contains(JsonNode dates, LocalDate date) {
        for (var value : dates) if (value.asString().equals(date.toString())) return true;
        return false;
    }

    private void send(String key, String time) throws InterruptedException {
        var request = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(8))
                .header("Title", "Home Workout")
                .POST(HttpRequest.BodyPublishers.ofString("Trening o " + time));
        if (!token.isBlank()) request.header("Authorization", "Bearer " + token);
        try {
            var response = http.send(request.build(), HttpResponse.BodyHandlers.discarding());
            if (response.statusCode()/100 == 2) {
                db.sql("INSERT OR IGNORE INTO reminders VALUES (?,?)")
                        .params(key, System.currentTimeMillis()).update();
            }
        } catch (IOException ignored) {
            System.getLogger("ntfy").log(System.Logger.Level.WARNING, "Reminder delivery failed");
        }
    }
}
