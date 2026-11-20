package com.peoplehub.util;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.regex.Pattern;

import com.peoplehub.dto.ReportTable;

/** Turns a report into CSV text that spreadsheets can open safely. */
public final class CsvWriter {

    private static final char BYTE_ORDER_MARK = '\uFEFF';
    private static final Pattern PLAIN_NUMBER = Pattern.compile("-?\\d+(\\.\\d+)?");

    private CsvWriter() {
    }

    public static byte[] write(ReportTable table) {
        StringBuilder csv = new StringBuilder();
        csv.append(BYTE_ORDER_MARK);
        appendRow(csv, table.columns());
        for (List<String> row : table.rows()) {
            appendRow(csv, row);
        }
        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static void appendRow(StringBuilder csv, List<String> cells) {
        for (int i = 0; i < cells.size(); i++) {
            if (i > 0) {
                csv.append(',');
            }
            csv.append(escape(cells.get(i)));
        }
        csv.append("\r\n");
    }

    /** Makes one cell safe: defuses formulas, then quotes it if it holds a comma, quote or line break. */
    static String escape(String value) {
        String text = neutraliseFormula(value == null ? "" : value);
        boolean mustQuote = text.contains(",") || text.contains("\"")
                || text.contains("\n") || text.contains("\r");
        if (text.contains("\"")) {
            text = text.replace("\"", "\"\"");
        }
        return mustQuote ? "\"" + text + "\"" : text;
    }

    // A spreadsheet treats a cell starting with = + - @ (or a tab or carriage return) as a formula.
    // Plain numbers such as -5 are left alone.
    private static String neutraliseFormula(String text) {
        if (text.isEmpty() || PLAIN_NUMBER.matcher(text).matches()) {
            return text;
        }
        char first = text.charAt(0);
        boolean dangerous = first == '=' || first == '+' || first == '-' || first == '@'
                || first == '\t' || first == '\r';
        return dangerous ? "'" + text : text;
    }
}