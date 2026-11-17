package com.peoplehub.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.peoplehub.dto.AuditLogResponse;
import com.peoplehub.dto.PageResponse;
import com.peoplehub.entity.AuditLog;
import com.peoplehub.repository.AuditLogRepository;
import com.peoplehub.security.PeopleHubAuthenticationToken;
import com.peoplehub.validation.PageRequestFactory;

import jakarta.persistence.criteria.Predicate;

@Service
public class AuditService {

    private static final List<String> SORT_FIELDS = List.of("createdAt", "action", "entityType");
    private static final int MAX_DETAILS = 500;

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    /** Records an action done by the signed-in user. It joins the caller's transaction. */
    @Transactional
    public void record(String action, String entityType, Long entityId, String details) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication instanceof PeopleHubAuthenticationToken token) {
            recordFor(token.getUserId(), token.getName(), action, entityType, entityId, details);
        } else {
            recordFor(null, "system", action, entityType, entityId, details);
        }
    }

    /** Records an action when nobody is signed in (for example a password reset). */
    @Transactional
    public void recordFor(Long actorUserId, String actorEmail, String action,
                          String entityType, Long entityId, String details) {
        repository.save(new AuditLog(actorUserId, actorEmail, action, entityType, entityId, shorten(details)));
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditLogResponse> search(String action, String entityType, String actorEmail,
                                                 int page, int size, String sortBy, String direction) {
        Pageable pageable = PageRequestFactory.create(page, size, sortBy, direction, SORT_FIELDS, "createdAt");

        Specification<AuditLog> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (hasText(action)) {
                predicates.add(cb.equal(root.get("action"), action.trim().toUpperCase()));
            }
            if (hasText(entityType)) {
                predicates.add(cb.equal(cb.lower(root.<String>get("entityType")), entityType.trim().toLowerCase()));
            }
            if (hasText(actorEmail)) {
                predicates.add(cb.equal(cb.lower(root.<String>get("actorEmail")), actorEmail.trim().toLowerCase()));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return PageResponse.from(repository.findAll(spec, pageable).map(this::toResponse));
    }

    private AuditLogResponse toResponse(AuditLog log) {
        return new AuditLogResponse(log.getId(), log.getCreatedAt(), log.getActorUserId(),
                log.getActorEmail(), log.getAction(), log.getEntityType(), log.getEntityId(), log.getDetails());
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private String shorten(String details) {
        if (details == null) {
            return null;
        }
        return details.length() <= MAX_DETAILS ? details : details.substring(0, MAX_DETAILS);
    }
}