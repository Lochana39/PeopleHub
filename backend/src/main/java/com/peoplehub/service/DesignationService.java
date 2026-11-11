package com.peoplehub.service;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.dto.DesignationRequest;
import com.peoplehub.dto.DesignationResponse;
import com.peoplehub.entity.Designation;
import com.peoplehub.exception.DuplicateResourceException;
import com.peoplehub.repository.DesignationRepository;

@Service
public class DesignationService {

    private final DesignationRepository designationRepository;

    public DesignationService(DesignationRepository designationRepository) {
        this.designationRepository = designationRepository;
    }

    @Transactional(readOnly = true)
    public List<DesignationResponse> list() {
        return designationRepository.findAll(Sort.by("title").ascending()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public DesignationResponse create(DesignationRequest request) {
        String title = request.title().trim();
        if (designationRepository.existsByTitleIgnoreCase(title)) {
            throw new DuplicateResourceException("A designation named '" + title + "' already exists");
        }
        return toResponse(designationRepository.save(new Designation(title)));
    }

    private DesignationResponse toResponse(Designation designation) {
        return new DesignationResponse(designation.getId(), designation.getTitle());
    }
}