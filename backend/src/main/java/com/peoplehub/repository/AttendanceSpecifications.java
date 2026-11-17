package com.peoplehub.repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import com.peoplehub.entity.Attendance;
import com.peoplehub.entity.AttendanceStatus;

import jakarta.persistence.criteria.Predicate;

public final class AttendanceSpecifications {

    private AttendanceSpecifications() {
    }

    public static Specification<Attendance> filter(Long employeeId, Long departmentId,
                                                   LocalDate from, LocalDate to,
                                                   AttendanceStatus status,
                                                   boolean missingCheckOutOnly, LocalDate today) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (employeeId != null) {
                predicates.add(cb.equal(root.get("employee").get("id"), employeeId));
            }
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("employee").get("department").get("id"), departmentId));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.<LocalDate>get("workDate"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.<LocalDate>get("workDate"), to));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (missingCheckOutOnly) {
                // Only PAST days count. Today's open record is simply "in progress".
                predicates.add(cb.isNull(root.get("checkOutAt")));
                predicates.add(cb.lessThan(root.<LocalDate>get("workDate"), today));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}