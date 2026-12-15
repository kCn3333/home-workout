package com.kcn333.homeworkout.journal;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.util.List;

@Repository
public class JournalRepository {
    public record Snapshot(long revision, String document) {}
    public record Entry(String kind, String document) {}

    private final JdbcClient db;

    public JournalRepository(JdbcClient db) {
        this.db = db;
    }

    public Snapshot current() {
        return db.sql("SELECT revision, document FROM journal WHERE id=1")
                .query(Snapshot.class).single();
    }

    public List<Entry> history() {
        return db.sql("SELECT kind, document FROM history ORDER BY id DESC")
                .query(Entry.class).list();
    }

    // One transaction keeps finishing a workout and advancing the rotation inseparable.
    @Transactional
    public long save(long revision, String document, Entry entry) {
        int changed = db.sql("""
                UPDATE journal SET document=?, revision=revision+1
                WHERE id=1 AND revision=?
                """).params(document, revision).update();
        if (changed != 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Stale journal revision");
        }
        if (entry != null) {
            db.sql("INSERT INTO history(kind, document) VALUES (?,?)")
                    .params(entry.kind(), entry.document()).update();
        }
        return revision + 1;
    }
}
