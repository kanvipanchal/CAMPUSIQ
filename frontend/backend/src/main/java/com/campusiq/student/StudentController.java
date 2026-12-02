package com.campusiq.student;

import com.campusiq.ai.AiService;
import com.campusiq.auth.AuthUser;
import com.campusiq.common.ApiResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/student")
public class StudentController {

    @Autowired
    private StudentAcademicService studentAcademicService;

    @Autowired
    private AiService aiService;

    @GetMapping("/academic-assistant")
    @PreAuthorize("hasRole('STUDENT')")
    public ResponseEntity<?> getAcademicAssistantResponse(
            @AuthenticationPrincipal AuthUser authUser,
            @RequestParam String question
    ) {
        Long studentId = authUser.getId();
        Map<String, Object> academicData = studentAcademicService.getStudentAcademicData(studentId);

        String prompt = String.format(
                "Student Data: %s. Question: %s", academicData.toString(), question
        );

        String aiResponse = aiService.getAiResponse(prompt);
        return ResponseEntity.ok(new ApiResponse<>(true, "AI Assistant Response", aiResponse));
    }
}