package com.peoplehub.controller;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.peoplehub.dto.LeaveRejectRequest;
import com.peoplehub.dto.LeaveRequestResponse;
import com.peoplehub.dto.PageResponse;
import com.peoplehub.entity.LeaveStatus;
import com.peoplehub.service.LeaveManagementService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/leaves")
public class LeaveManagementController {

    private final LeaveManagementService leaveManagementService;

    public LeaveManagementController(LeaveManagementService leaveManagementService) {
        this.leaveManagementService = leaveManagementService;
    }

    @GetMapping
    public PageResponse<LeaveRequestResponse> list(
            @RequestParam(name = "employeeId", required = false) Long employeeId,
            @RequestParam(name = "departmentId", required = false) Long departmentId,
            @RequestParam(name = "leaveTypeId", required = false) Long leaveTypeId,
            @RequestParam(name = "status", required = false) LeaveStatus status,
            @RequestParam(name = "from", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(name = "to", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "sortBy", required = false) String sortBy,
            @RequestParam(name = "direction", defaultValue = "desc") String direction) {
        return leaveManagementService.list(employeeId, departmentId, leaveTypeId, status, from, to,
                page, size, sortBy, direction);
    }

    @PatchMapping("/{id}/approve")
    public LeaveRequestResponse approve(@PathVariable("id") Long id) {
        return leaveManagementService.approve(id);
    }

    @PatchMapping("/{id}/reject")
    public LeaveRequestResponse reject(@PathVariable("id") Long id,
                                       @Valid @RequestBody LeaveRejectRequest request) {
        return leaveManagementService.reject(id, request.reason());
    }
}