package com.peoplehub.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.dto.LeaveTypeRequest;
import com.peoplehub.dto.LeaveTypeResponse;
import com.peoplehub.entity.LeaveType;
import com.peoplehub.entity.Role;
import com.peoplehub.exception.BadRequestException;
import com.peoplehub.exception.DuplicateResourceException;
import com.peoplehub.exception.ResourceNotFoundException;
import com.peoplehub.mapper.LeaveMapper;
import com.peoplehub.repository.LeaveTypeRepository;
import com.peoplehub.security.SecurityUtils;

@Service
public class LeaveTypeService {

    private final LeaveTypeRepository repository;
    private final LeaveMapper mapper;
    private final AuditService auditService;

    public LeaveTypeService(LeaveTypeRepository repository, LeaveMapper mapper, AuditService auditService) {
        this.repository = repository;
        this.mapper = mapper;
        this.auditService = auditService;
    }

    /** Everyone sees active types. Only an ADMIN can also ask for inactive ones. */
    @Transactional(readOnly = true)
    public List<LeaveTypeResponse> list(boolean includeInactive) {
        boolean all = includeInactive && SecurityUtils.currentRole() == Role.ADMIN;
        List<LeaveType> types = all ? repository.findAllByOrderByNameAsc()
                : repository.findByActiveTrueOrderByNameAsc();
        return types.stream().map(mapper::toTypeResponse).toList();
    }

    @Transactional
    public LeaveTypeResponse create(LeaveTypeRequest request) {
        String name = request.name().trim();
        if (repository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("A leave type named '" + name + "' already exists");
        }

        LeaveType type = new LeaveType(name, normalize(request.description()),
                resolveAnnualDays(request), request.requiresBalance());
        if (request.active() != null) {
            type.setActive(request.active());
        }

        LeaveType saved = repository.save(type);
        auditService.record("LEAVE_TYPE_CREATED", "LeaveType", saved.getId(), "Created leave type " + name);
        return mapper.toTypeResponse(saved);
    }

    @Transactional
    public LeaveTypeResponse update(Long id, LeaveTypeRequest request) {
        LeaveType type = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Leave type", id));

        String name = request.name().trim();
        if (repository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new DuplicateResourceException("A leave type named '" + name + "' already exists");
        }

        type.setName(name);
        type.setDescription(normalize(request.description()));
        type.setRequiresBalance(request.requiresBalance());
        type.setAnnualDays(resolveAnnualDays(request));
        if (request.active() != null) {
            type.setActive(request.active());
        }

        LeaveType saved = repository.save(type);
        auditService.record("LEAVE_TYPE_UPDATED", "LeaveType", id, "Updated leave type " + name);
        return mapper.toTypeResponse(saved);
    }

    // A type with a balance needs at least 1 day. A type without a balance always stores 0.
    private int resolveAnnualDays(LeaveTypeRequest request) {
        if (!request.requiresBalance()) {
            return 0;
        }
        if (request.annualDays() < 1) {
            throw new BadRequestException("A leave type with a balance needs at least 1 annual day");
        }
        return request.annualDays();
    }

    private String normalize(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}