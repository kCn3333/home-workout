package com.kcn333.homeworkout;

import com.kcn333.homeworkout.journal.JournalRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:sqlite::memory:", "ntfy.url="})
class JournalTest {
    @Autowired JournalRepository journal;

    @Test
    void staleTabCannotAppendDuplicateResults() {
        var before = journal.current();
        var result = new JournalRepository.Entry("workout", "{\"at\":1}");
        journal.save(before.revision(), before.document(), result);
        assertThrows(ResponseStatusException.class,
                () -> journal.save(before.revision(), before.document(), result));
        assertEquals(1, journal.history().size());
        assertEquals(before.revision()+1, journal.current().revision());
    }
}
