package com.peoplehub.repository;

import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import com.peoplehub.entity.Employee;
import com.peoplehub.entity.EmployeeStatus;

import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;

public final class EmployeeSpecifications {

    private static final char ESCAPE = '!';

    private EmployeeSpecifications() {
    }

    public static Specification<Employee> filter(String search, Long departmentId,
                                                 Long designationId, EmployeeStatus status) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (search != null && !search.isBlank()) {
                String pattern = "%" + escapeLike(search.trim().toLowerCase()) + "%";
                Expression<String> fullName = cb.lower(
                        cb.concat(cb.concat(root.<String>get("firstName"), " "), root.<String>get("lastName")));
                predicates.add(cb.or(
                        cb.like(fullName, pattern, ESCAPE),
                        cb.like(cb.lower(root.<String>get("employeeCode")), pattern, ESCAPE),
                        cb.like(cb.lower(root.<String>get("email")), pattern, ESCAPE)));
            }
            if (departmentId != null) {
                predicates.add(cb.equal(root.get("department").get("id"), departmentId));
            }
            if (designationId != null) {
                predicates.add(cb.equal(root.get("designation").get("id"), designationId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    // Stops a user's own % or _ characters from acting as wildcards.
    private static String escapeLike(String value) {
        return value.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }
}