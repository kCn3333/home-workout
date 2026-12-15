package com.kcn333.homeworkout.journal;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import java.util.List;

@RestController
@RequestMapping("/api/v1/journal")
public class JournalController {
    public record View(JournalRepository.Snapshot snapshot, List<JournalRepository.Entry> entries) {}
    public record Change(long revision, JsonNode state, String kind, JsonNode entry) {}

    private final JournalRepository repository;

    public JournalController(JournalRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    @Transactional
    public View read() {
        return new View(repository.current(), repository.history());
    }

    @PutMapping(consumes = "application/json")
    public long update(@RequestBody Change change) {
        JsonNode state = change.state();
        require(state != null && state.isObject() && state.path("plans").isArray()
                && state.path("custom").isArray() && state.has("session") && state.has("active"));
        JournalRepository.Entry entry = null;
        if (change.kind() != null) {
            JsonNode data = change.entry();
            require(data != null && data.path("at").isNumber());
            switch (change.kind()) {
                case "measurement" -> require(data.path("values").isArray()
                        && data.path("values").path(0).asDouble(0) > 0);
                case "workout" -> require(data.path("items").isArray()
                        && data.path("items").size() > 0 && state.path("session").isNull());
                default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
            }
            entry = new JournalRepository.Entry(change.kind(), data.toString());
        }
        return repository.save(change.revision(), state.toString(), entry);
    }

    private static void require(boolean valid) {
        if (!valid) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    }
}
