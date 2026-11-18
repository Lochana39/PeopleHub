package com.peoplehub.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.config.AttendancePolicy;
import com.peoplehub.dto.HolidayRequest;
import com.peoplehub.dto.HolidayResponse;
import com.peoplehub.entity.Holiday;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.exception.DuplicateResourceException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.repository.HolidayRepository;

@Service
public class HolidayService {

    private final HolidayRepository repository;
    private final AuditService auditService;
    private final AttendancePolicy policy;

    public HolidayService(HolidayRepository repository, AuditService auditService, AttendancePolicy policy) {
        this.repository = repository;
        this.auditService = auditService;
        this.policy = policy;
    }

    @Transactional(readOnly = true)
    public List<HolidayResponse> list(Integer year) {
        int selected = year == null ? policy.today().getYear() : year;
        if (selected < 2000 || selected > 2100) {
            throw new BadRequestException("Year must be between 2000 and 2100");
        }
        return repository.findByHolidayDateBetweenOrderByHolidayDate(
                        LocalDate.of(selected, 1, 1), LocalDate.of(selected, 12, 31))
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public HolidayResponse create(HolidayRequest request) {
        if (repository.existsByHolidayDate(request.date())) {
            throw new DuplicateResourceException("A holiday already exists on " + request.date());
        }
        Holiday saved = repository.save(new Holiday(request.date(), request.name().trim()));
        auditService.record("HOLIDAY_CREATED", "Holiday", saved.getId(),
                "Added holiday " + saved.getName() + " on " + saved.getHolidayDate());
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        Holiday holiday = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Holiday", id));
        String details = "Removed holiday " + holiday.getName() + " on " + holiday.getHolidayDate();
        repository.delete(holiday);
        auditService.record("HOLIDAY_DELETED", "Holiday", id, details);
    }

    private HolidayResponse toResponse(Holiday holiday) {
        return new HolidayResponse(holiday.getId(), holiday.getHolidayDate(), holiday.getName());
    }
}