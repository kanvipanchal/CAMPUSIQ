package com.campusiq.marks;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Map;

@Repository
public interface MarksRepository extends JpaRepository<Marks, Long> {

    @Query("SELECT m.subject.name AS subjectName, m.obtainedMarks AS marks FROM Marks m WHERE m.student.id = :studentId AND m.obtainedMarks < 60")
    Map<String, Double> findSubjectsWithLowMarks(Long studentId);
}