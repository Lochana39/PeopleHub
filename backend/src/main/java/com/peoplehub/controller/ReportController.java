package com.peoplehub.controller;

import java.nio.charset.StandardCharsets;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.peoplehub.dto.ReportTable;
import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.service.ReportService;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/employee-directory")
    public ResponseEntity<Object> employeeDirectory(
            @RequestParam(name = "departmentId", required = false) Long departmentId,
            @RequestParam(name = "status", required = false) EmployeeStatus status,
            @RequestParam(name = "format", defaultValue = "json") String format) {
        boolean csv = isCsv(format);
        return respond(reportService.employeeDirectory(departmentId, status), csv);
    }

    @GetMapping("/department-summary")
    public ResponseEntity<Object> departmentSummary(
            @RequestParam(name = "format", defaultValue = "json") String format) {
        boolean csv = isCsv(format);
        return respond(reportService.departmentSummary(), csv);
    }

    @GetMapping("/attendance-monthly")
    public ResponseEntity<Object> attendanceMonthly(
            @RequestParam(name = "month", required = false) String month,
            @RequestParam(name = "departmentId", required = false) Long departmentId,
            @RequestParam(name = "format", defaultValue = "json") String format) {
        boolean csv = isCsv(format);
        return respond(reportService.attendanceMonthly(month, departmentId), csv);
    }

    @GetMapping("/leave-utilization")
    public ResponseEntity<Object> leaveUtilization(
            @RequestParam(name = "year", required = false) Integer year,
            @RequestParam(name = "departmentId", required = false) Long departmentId,
            @RequestParam(name = "format", defaultValue = "json") String format) {
        boolean csv = isCsv(format);
        return respond(reportService.leaveUtilization(year, departmentId), csv);
    }

    // The format is checked first, so a wrong value fails before any report is built.
    private boolean isCsv(String format) {
        if ("csv".equalsIgnoreCase(format)) {
            return true;
        }
        if ("json".equalsIgnoreCase(format)) {
            return false;
        }
        throw new BadRequestException("Format must be 'json' or 'csv'");
    }

    private ResponseEntity<Object> respond(ReportTable table, boolean csv) {
        if (!csv) {
            return ResponseEntity.ok(table);
        }

        byte[] file = reportService.toCsv(table);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(table.name() + ".csv").build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body((Object) file);
    }
}