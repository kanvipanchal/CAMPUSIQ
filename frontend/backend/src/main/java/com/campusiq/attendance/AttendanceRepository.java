package com.campusiq.attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    java.util.List<Attendance> findByStudent_Id(Long studentId);
    java.util.List<Attendance> findByFaculty_Id(Long facultyId);
    java.util.List<Attendance> findBySubject_Id(Long subjectId);
    java.util.Optional<Attendance> findByStudent_IdAndSubject_IdAndAttendanceDate(Long studentId, Long subjectId,
                                                                                    java.time.LocalDate attendanceDate);

}