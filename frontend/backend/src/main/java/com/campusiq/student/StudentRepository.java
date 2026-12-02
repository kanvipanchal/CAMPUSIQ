package com.campusiq.student;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StudentRepository extends JpaRepository<Student, Long> {
    java.util.Optional<Student> findByEmail(String email);
    java.util.Optional<Student> findByEmailIgnoreCase(String email);
    java.util.List<Student> findByClassEntity_Id(Long classId);
}