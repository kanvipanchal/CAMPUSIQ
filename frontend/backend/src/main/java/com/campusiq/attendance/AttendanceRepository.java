package com.campusiq.attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    @Query("SELECT (COUNT(CASE WHEN a.status = 'PRESENT' THEN 1 END) * 100.0) / COUNT(a) FROM Attendance a WHERE a.student.id = :studentId")
    double findAttendancePercentageByStudentId(Long studentId);
}