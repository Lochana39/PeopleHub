package com.peoplehub.controller;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.peoplehub.dto.AttendanceCorrectionRequest;
import com.peoplehub.dto.AttendanceMonthlyReport;
import com.peoplehub.dto.AttendanceResponse;
import com.peoplehub.dto.AttendanceTodayResponse;
import com.peoplehub.dto.PageResponse;
import com.peoplehub.entity.AttendanceStatus;
import com.peoplehub.service.AttendanceService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/attendance")
public class AttendanceController {

    private final AttendanceService attendanceService;

    public AttendanceController(AttendanceService attendanceService) {
        this.attendanceService = attendanceService;
    }

    // ----- own attendance (every signed-in user) -----

    @PostMapping("/check-in")
    public ResponseEntity<AttendanceResponse> checkIn() {
        return ResponseEntity.status(HttpStatus.CREATED).body(attendanceService.checkIn());
    }

    @PostMapping("/check-out")
    public AttendanceResponse checkOut() {
        return attendanceService.checkOut();
    }

    @GetMapping("/me/today")
    public AttendanceTodayResponse today() {
        return attendanceService.today();
    }

    @GetMapping("/me")
    public PageResponse<AttendanceResponse> myHistory(
            @RequestParam(name = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "sortBy", required = false) String sortBy,
            @RequestParam(name = "direction", defaultValue = "desc") String direction) {
        return attendanceService.myHistory(from, to, page, size, sortBy, direction);
    }

    @GetMapping("/me/summary")
    public AttendanceMonthlyReport mySummary(
            @RequestParam(name = "month", required = false) String month) {
        return attendanceService.myReport(month);
    }

    // ----- all employees (ADMIN and HR) -----

    @GetMapping
    public PageResponse<AttendanceResponse> list(
            @RequestParam(name = "employeeId", required = false) Long employeeId,
            @RequestParam(name = "departmentId", required = false) Long departmentId,
            @RequestParam(name = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(name = "status", required = false) AttendanceStatus status,
            @RequestParam(name = "missingCheckOut", required = false) Boolean missingCheckOut,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "sortBy", required = false) String sortBy,
            @RequestParam(name = "direction", defaultValue = "desc") String direction) {
        return attendanceService.list(employeeId, departmentId, from, to, status, missingCheckOut,
                page, size, sortBy, direction);
    }

    @GetMapping("/summary")
    public AttendanceMonthlyReport summary(
            @RequestParam(name = "month", required = false) String month,
            @RequestParam(name = "departmentId", required = false) Long departmentId) {
        return attendanceService.report(month, departmentId);
    }

    @PatchMapping("/{id}/correction")
    public AttendanceResponse correct(@PathVariable("id") Long id,
                                      @Valid @RequestBody AttendanceCorrectionRequest request) {
        return attendanceService.correct(id, request);
    }
}