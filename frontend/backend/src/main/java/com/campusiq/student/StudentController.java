package com.campusiq.student;

import com.campusiq.ai.AiService;
import com.campusiq.ai.AcademicAssistantRequest;
import com.campusiq.ai.AcademicAssistantResponse;
import com.campusiq.auth.AuthUser;
import com.campusiq.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/student")
public class StudentController {
    private final StudentAcademicService studentAcademicService;
    private final AiService aiService;

    public StudentController(StudentAcademicService studentAcademicService, AiService aiService) {
        this.studentAcademicService = studentAcademicService;
        this.aiService = aiService;
    }

    @PostMapping("/academic-assistant")
    @PreAuthorize("hasRole('STUDENT')")
    public ApiResponse<AcademicAssistantResponse> getAcademicAssistantResponse(
            @AuthenticationPrincipal AuthUser authUser,
            @Valid @RequestBody AcademicAssistantRequest request
    ) {
        StudentAcademicSummary summary = studentAcademicService.getStudentAcademicData(authUser.getId());
        Optional<String> answer = aiService.getAiResponse(request.question(), summary);
        String message = answer.isPresent()
                ? "Academic suggestions generated"
                : "AI suggestions are unavailable; calculated academic information is included";
        return new ApiResponse<>(true, message,
                new AcademicAssistantResponse(summary, answer.orElse(null), answer.isPresent()));
    }
}