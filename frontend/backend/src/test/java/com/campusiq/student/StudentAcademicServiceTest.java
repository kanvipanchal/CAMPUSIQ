package com.campusiq.student;

import com.campusiq.attendance.Attendance;
import com.campusiq.attendance.AttendanceRepository;
import com.campusiq.marks.Marks;
import com.campusiq.marks.MarksRepository;
import com.campusiq.subject.Subject;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class StudentAcademicServiceTest {
    private final AttendanceRepository attendanceRepository = mock(AttendanceRepository.class);
    private final MarksRepository marksRepository = mock(MarksRepository.class);
    private final StudentAcademicService service =
            new StudentAcademicService(attendanceRepository, marksRepository);

    @Test
    void summarizesAttendanceAndOnlyPublishedMarksForRequestedStudent() {
        Subject compilers = subject(1L, "Compilers");
        Subject databases = subject(2L, "Databases");
        when(attendanceRepository.findByStudent_Id(42L)).thenReturn(List.of(
                attendance(compilers, Attendance.AttendanceStatus.PRESENT),
                attendance(compilers, Attendance.AttendanceStatus.LATE),
                attendance(compilers, Attendance.AttendanceStatus.ABSENT),
                attendance(compilers, Attendance.AttendanceStatus.EXCUSED)));
        when(marksRepository.findByStudent_Id(42L)).thenReturn(List.of(
                mark(compilers, 70, 100, true),
                mark(compilers, 10, 100, false),
                mark(databases, 5, 10, true)));

        StudentAcademicSummary summary = service.getStudentAcademicData(42L);

        assertEquals(4, summary.totalAttendanceSessions());
        assertEquals(2, summary.attendedSessions());
        assertEquals(50.0, summary.attendancePercentage());
        assertEquals(2, summary.publishedAssessmentCount());
        assertEquals(68.2, summary.averageMarksPercentage());
        assertEquals(List.of("Databases"), summary.lowMarkSubjects());
        StudentAcademicSummary.SubjectPerformance compilersResult = summary.subjectPerformance().stream()
                .filter(subject -> subject.subjectName().equals("Compilers"))
                .findFirst()
                .orElseThrow();
        assertEquals(1, compilersResult.publishedAssessments());
        assertEquals(70.0, compilersResult.averagePercentage());
        verify(attendanceRepository).findByStudent_Id(42L);
        verify(marksRepository).findByStudent_Id(42L);
    }

    @Test
    void returnsEmptySummaryWhenStudentHasNoRecords() {
        when(attendanceRepository.findByStudent_Id(42L)).thenReturn(List.of());
        when(marksRepository.findByStudent_Id(42L)).thenReturn(List.of());

        StudentAcademicSummary summary = service.getStudentAcademicData(42L);

        assertEquals(0, summary.totalAttendanceSessions());
        assertEquals(0, summary.attendancePercentage());
        assertEquals(0, summary.publishedAssessmentCount());
        assertEquals(0, summary.averageMarksPercentage());
        assertEquals(List.of(), summary.attendanceBySubject());
        assertEquals(List.of(), summary.subjectPerformance());
        assertEquals(List.of(), summary.lowMarkSubjects());
    }

    private static Subject subject(Long id, String name) {
        Subject subject = new Subject();
        subject.setId(id);
        subject.setName(name);
        return subject;
    }

    private static Attendance attendance(Subject subject, Attendance.AttendanceStatus status) {
        Attendance attendance = new Attendance();
        attendance.setSubject(subject);
        attendance.setStatus(status);
        return attendance;
    }

    private static Marks mark(Subject subject, double obtained, double maximum, boolean published) {
        Marks marks = new Marks();
        marks.setSubject(subject);
        marks.setObtainedMarks(obtained);
        marks.setMaximumMarks(maximum);
        marks.setExaminationType("FINAL");
        marks.setPublished(published);
        return marks;
    }
}
