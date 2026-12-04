package com.peoplehub.util;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.peoplehub.dto.ReportTable;

class CsvWriterTest {

    @Test
    void plainTextIsNotChanged() {
        assertThat(CsvWriter.escape("Engineering")).isEqualTo("Engineering");
    }

    @Test
    void aCommaForcesQuotes() {
        assertThat(CsvWriter.escape("Verma, Nikhil")).isEqualTo("\"Verma, Nikhil\"");
    }

    @Test
    void quotesInsideTextAreDoubled() {
        assertThat(CsvWriter.escape("say \"hi\"")).isEqualTo("\"say \"\"hi\"\"\"");
    }

    @Test
    void aLineBreakForcesQuotes() {
        assertThat(CsvWriter.escape("line one\nline two")).isEqualTo("\"line one\nline two\"");
    }

    @Test
    void formulasAreDefused() {
        assertThat(CsvWriter.escape("=1+1")).isEqualTo("'=1+1");
        assertThat(CsvWriter.escape("+cmd")).isEqualTo("'+cmd");
        assertThat(CsvWriter.escape("-cmd")).isEqualTo("'-cmd");
        assertThat(CsvWriter.escape("@SUM(A1)")).isEqualTo("'@SUM(A1)");
    }

    @Test
    void plainNumbersAreNotTouched() {
        assertThat(CsvWriter.escape("-5")).isEqualTo("-5");
        assertThat(CsvWriter.escape("16.7")).isEqualTo("16.7");
    }

    @Test
    void nullBecomesAnEmptyCell() {
        assertThat(CsvWriter.escape(null)).isEmpty();
    }

    @Test
    void theFileStartsWithAByteOrderMarkAndUsesWindowsLineEndings() {
        ReportTable table = new ReportTable("demo", List.of("A", "B"), List.of(List.of("1", "x,y")));

        String text = new String(CsvWriter.write(table), StandardCharsets.UTF_8);

        assertThat(text).isEqualTo("\uFEFFA,B\r\n1,\"x,y\"\r\n");
    }
}