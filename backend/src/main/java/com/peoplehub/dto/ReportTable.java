package com.peoplehub.dto;

import java.util.List;

/** A report as plain rows and columns. The same object is shown as JSON or downloaded as CSV. */
public record ReportTable(String name, List<String> columns, List<List<String>> rows) {
}