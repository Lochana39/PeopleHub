package com.peoplehub.repository;

import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.peoplehub.entity.Employee;

public interface EmployeeRepository extends JpaRepository<Employee, Long>, JpaSpecificationExecutor<Employee> {

    // Loads department and designation in the same query, so a list of 10 employees is not 21 queries.
    @Override
    @EntityGraph(attributePaths = {"department", "designation"})
    Page<Employee> findAll(Specification<Employee> spec, Pageable pageable);

    Optional<Employee> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    boolean existsByEmployeeCode(String employeeCode);

    boolean existsByDepartmentId(Long departmentId);

    boolean existsByIdAndDepartmentId(Long id, Long departmentId);

    long countByDepartmentId(Long departmentId);
}