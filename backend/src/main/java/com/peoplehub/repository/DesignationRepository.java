package com.peoplehub.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.peoplehub.entity.Designation;

public interface DesignationRepository extends JpaRepository<Designation, Long> {

    Optional<Designation> findByTitleIgnoreCase(String title);

    boolean existsByTitleIgnoreCase(String title);
}