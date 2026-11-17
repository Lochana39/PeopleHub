package com.peoplehub.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.peoplehub.entity.EmployeeStatus;
import com.peoplehub.entity.Role;
import com.peoplehub.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {

    @Query("select u from User u join fetch u.employee where lower(u.email) = lower(:email)")
    Optional<User> findByEmailWithEmployee(@Param("email") String email);

    @Query("select u from User u join fetch u.employee where u.id = :id")
    Optional<User> findByIdWithEmployee(@Param("id") Long id);

    Optional<User> findByEmployeeId(Long employeeId);

    boolean existsByEmployeeId(Long employeeId);

    boolean existsByEmailIgnoreCase(String email);

    @Query("select count(u) from User u where u.role = :role and u.enabled = true and u.employee.status = :status")
    long countActiveByRole(@Param("role") Role role, @Param("status") EmployeeStatus status);
}