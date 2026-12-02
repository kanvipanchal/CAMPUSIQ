package com.campusiq.marks;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MarksRepository extends JpaRepository<Marks, Long> {

    java.util.List<Marks> findByStudent_Id(Long studentId);
    java.util.List<Marks> findBySubject_Id(Long subjectId);
    java.util.Optional<Marks> findByStudent_IdAndSubject_IdAndExaminationType(Long studentId, Long subjectId,
                                                                              String examinationType);

}