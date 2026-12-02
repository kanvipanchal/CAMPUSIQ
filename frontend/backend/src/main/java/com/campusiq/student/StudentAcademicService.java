package com.campusiq.student;

import com.campusiq.attendance.AttendanceRepository;
import com.campusiq.marks.MarksRepository;
import com.campusiq.subject.SubjectRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.HashMap;
import java.util.Map;

@Service
public class StudentAcademicService {

    @Autowired
    private AttendanceRepository attendanceRepository;

    @Autowired
    private MarksRepository marksRepository;

    @Autowired
    private SubjectRepository subjectRepository;

    public Map<String, Object> getStudentAcademicData(Long studentId) {
        Map<String, Object> academicData = new HashMap<>();

        // Calculate attendance percentage
        java.util.List<com.campusiq.attendance.Attendance> attendance = attendanceRepository.findByStudent_Id(studentId);
        double attendancePercentage = attendance.isEmpty() ? 0 : attendance.stream()
                .filter(row -> row.getStatus() == com.campusiq.attendance.Attendance.AttendanceStatus.PRESENT ||
                        row.getStatus() == com.campusiq.attendance.Attendance.AttendanceStatus.LATE).count() * 100.0 / attendance.size();
        academicData.put("attendancePercentage", attendancePercentage);

        Map<String, Double> lowMarksSubjects = new HashMap<>();
        marksRepository.findByStudent_Id(studentId).stream().filter(mark -> mark.getObtainedMarks() < 60)
                .forEach(mark -> lowMarksSubjects.put(mark.getSubject().getName(), mark.getObtainedMarks()));
        academicData.put("lowMarksSubjects", lowMarksSubjects);

        return academicData;
    }
}