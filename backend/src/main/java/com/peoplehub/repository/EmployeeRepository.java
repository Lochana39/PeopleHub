package com.peoplehub.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.peoplehub.entity.Employee;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    boolean existsByEmployeeCode(String employeeCode);

    boolean existsByDepartmentId(Long departmentId);

    boolean existsByIdAndDepartmentId(Long id, Long departmentId);

    long countByDepartmentId(Long departmentId);
}