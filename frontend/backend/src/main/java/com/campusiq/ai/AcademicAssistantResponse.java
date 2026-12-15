package com.campusiq.ai;

import com.campusiq.student.StudentAcademicSummary;

public record AcademicAssistantResponse(
        StudentAcademicSummary summary,
        String answer,
        boolean aiAvailable) {
}
