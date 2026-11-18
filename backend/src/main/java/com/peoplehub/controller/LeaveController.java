package com.peoplehub.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.peoplehub.dto.LeaveApplyRequest;
import com.peoplehub.dto.LeaveBalanceResponse;
import com.peoplehub.dto.LeaveRequestResponse;
import com.peoplehub.dto.PageResponse;
import com.peoplehub.entity.LeaveStatus;
import com.peoplehub.service.LeaveService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/leaves")
public class LeaveController {

    private final LeaveService leaveService;

    public LeaveController(LeaveService leaveService) {
        this.leaveService = leaveService;
    }

    @PostMapping
    public ResponseEntity<LeaveRequestResponse> apply(@Valid @RequestBody LeaveApplyRequest request) {
        LeaveRequestResponse created = leaveService.apply(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping("/me")
    public PageResponse<LeaveRequestResponse> myRequests(
            @RequestParam(name = "status", required = false) LeaveStatus status,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size,
            @RequestParam(name = "sortBy", required = false) String sortBy,
            @RequestParam(name = "direction", defaultValue = "desc") String direction) {
        return leaveService.myRequests(status, page, size, sortBy, direction);
    }

    @GetMapping("/balances/me")
    public List<LeaveBalanceResponse> myBalances(
            @RequestParam(name = "year", required = false) Integer year) {
        return leaveService.myBalances(year);
    }

    @GetMapping("/{id}")
    public LeaveRequestResponse get(@PathVariable("id") Long id) {
        return leaveService.get(id);
    }

    @PatchMapping("/{id}/cancel")
    public LeaveRequestResponse cancel(@PathVariable("id") Long id) {
        return leaveService.cancel(id);
    }
}