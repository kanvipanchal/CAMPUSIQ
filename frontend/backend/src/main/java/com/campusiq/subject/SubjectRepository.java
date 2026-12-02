package com.campusiq.subject;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SubjectRepository extends JpaRepository<Subject, Long> {
    java.util.List<Subject> findByClassEntity_Id(Long classId);
    java.util.List<Subject> findByFaculty_Id(Long facultyId);
}