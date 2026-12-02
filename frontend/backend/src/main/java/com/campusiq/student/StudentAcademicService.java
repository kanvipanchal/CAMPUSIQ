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
        double attendancePercentage = attendanceRepository.findAttendancePercentageByStudentId(studentId);
        academicData.put("attendancePercentage", attendancePercentage);

        // Find subjects with low marks
        Map<String, Double> lowMarksSubjects = marksRepository.findSubjectsWithLowMarks(studentId);
        academicData.put("lowMarksSubjects", lowMarksSubjects);

        return academicData;
    }
}