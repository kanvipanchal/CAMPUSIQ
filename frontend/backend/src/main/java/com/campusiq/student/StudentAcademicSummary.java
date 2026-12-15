package com.campusiq.student;

import java.util.List;

public record StudentAcademicSummary(
        int totalAttendanceSessions,
        int attendedSessions,
        double attendancePercentage,
        List<SubjectAttendance> attendanceBySubject,
        int publishedAssessmentCount,
        double averageMarksPercentage,
        List<SubjectPerformance> subjectPerformance,
        List<String> lowMarkSubjects) {

    public StudentAcademicSummary {
        attendanceBySubject = List.copyOf(attendanceBySubject);
        subjectPerformance = List.copyOf(subjectPerformance);
        lowMarkSubjects = List.copyOf(lowMarkSubjects);
    }

    public record SubjectAttendance(
            String subjectName,
            int totalSessions,
            int attendedSessions,
            double percentage) {
    }

    public record SubjectPerformance(
            String subjectName,
            int publishedAssessments,
            double averagePercentage,
            List<AssessmentResult> assessments) {
        public SubjectPerformance {
            assessments = List.copyOf(assessments);
        }
    }

    public record AssessmentResult(
            String examType,
            double obtainedMarks,
            double maximumMarks,
            double percentage,
            String grade) {
    }
}
