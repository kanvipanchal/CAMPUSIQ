package com.campusiq.student;

import com.campusiq.attendance.Attendance;
import com.campusiq.attendance.AttendanceRepository;
import com.campusiq.common.ApiMapper;
import com.campusiq.marks.Marks;
import com.campusiq.marks.MarksRepository;
import com.campusiq.subject.Subject;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class StudentAcademicService {
    private static final double LOW_MARKS_PERCENTAGE = 60.0;

    private final AttendanceRepository attendanceRepository;
    private final MarksRepository marksRepository;

    public StudentAcademicService(
            AttendanceRepository attendanceRepository,
            MarksRepository marksRepository) {
        this.attendanceRepository = attendanceRepository;
        this.marksRepository = marksRepository;
    }

    public StudentAcademicSummary getStudentAcademicData(Long studentId) {
        List<Attendance> attendance = attendanceRepository.findByStudent_Id(studentId).stream()
                .filter(row -> row.getSubject() != null)
                .toList();
        Map<Long, List<Attendance>> attendanceBySubject = new LinkedHashMap<>();
        attendance.forEach(row -> attendanceBySubject
                .computeIfAbsent(row.getSubject().getId(), ignored -> new ArrayList<>())
                .add(row));

        long attendedSessions = attendance.stream().filter(StudentAcademicService::isAttended).count();
        List<StudentAcademicSummary.SubjectAttendance> subjectAttendance = attendanceBySubject.values().stream()
                .map(StudentAcademicService::summarizeAttendance)
                .sorted(Comparator.comparing(
                        StudentAcademicSummary.SubjectAttendance::subjectName, String.CASE_INSENSITIVE_ORDER))
                .toList();

        List<Marks> publishedMarks = marksRepository.findByStudent_Id(studentId).stream()
                .filter(mark -> Boolean.TRUE.equals(mark.getPublished()))
                .filter(mark -> mark.getSubject() != null
                        && mark.getMaximumMarks() != null && mark.getMaximumMarks() > 0
                        && mark.getObtainedMarks() != null)
                .toList();
        Map<Long, List<Marks>> marksBySubject = new LinkedHashMap<>();
        publishedMarks.forEach(mark -> marksBySubject
                .computeIfAbsent(mark.getSubject().getId(), ignored -> new ArrayList<>())
                .add(mark));

        List<StudentAcademicSummary.SubjectPerformance> subjectPerformance = marksBySubject.values().stream()
                .map(StudentAcademicService::summarizeMarks)
                .sorted(Comparator.comparing(
                        StudentAcademicSummary.SubjectPerformance::subjectName, String.CASE_INSENSITIVE_ORDER))
                .toList();
        List<String> lowMarkSubjects = subjectPerformance.stream()
                .filter(subject -> subject.averagePercentage() < LOW_MARKS_PERCENTAGE)
                .map(StudentAcademicSummary.SubjectPerformance::subjectName)
                .toList();

        double obtainedMarks = publishedMarks.stream().mapToDouble(Marks::getObtainedMarks).sum();
        double maximumMarks = publishedMarks.stream().mapToDouble(Marks::getMaximumMarks).sum();
        return new StudentAcademicSummary(
                attendance.size(),
                (int) attendedSessions,
                percentage(attendedSessions, attendance.size()),
                subjectAttendance,
                publishedMarks.size(),
                percentage(obtainedMarks, maximumMarks),
                subjectPerformance,
                lowMarkSubjects);
    }

    private static boolean isAttended(Attendance row) {
        return row.getStatus() == Attendance.AttendanceStatus.PRESENT
                || row.getStatus() == Attendance.AttendanceStatus.LATE;
    }

    private static StudentAcademicSummary.SubjectAttendance summarizeAttendance(List<Attendance> rows) {
        Subject subject = rows.get(0).getSubject();
        long attended = rows.stream().filter(StudentAcademicService::isAttended).count();
        return new StudentAcademicSummary.SubjectAttendance(
                subject.getName(), rows.size(), (int) attended, percentage(attended, rows.size()));
    }

    private static StudentAcademicSummary.SubjectPerformance summarizeMarks(List<Marks> marks) {
        Subject subject = marks.get(0).getSubject();
        double obtained = marks.stream().mapToDouble(Marks::getObtainedMarks).sum();
        double maximum = marks.stream().mapToDouble(Marks::getMaximumMarks).sum();
        List<StudentAcademicSummary.AssessmentResult> assessments = marks.stream()
                .map(mark -> {
                    double score = percentage(mark.getObtainedMarks(), mark.getMaximumMarks());
                    return new StudentAcademicSummary.AssessmentResult(
                            mark.getExaminationType(),
                            mark.getObtainedMarks(),
                            mark.getMaximumMarks(),
                            score,
                            ApiMapper.grade(mark.getObtainedMarks(), mark.getMaximumMarks()));
                })
                .toList();
        return new StudentAcademicSummary.SubjectPerformance(
                subject.getName(),
                marks.size(),
                percentage(obtained, maximum),
                assessments);
    }

    private static double percentage(double amount, double maximum) {
        return maximum <= 0 ? 0 : Math.round(amount * 1000.0 / maximum) / 10.0;
    }
}
