package com.campusiq.ai;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AcademicAssistantRequest(
        @NotBlank @Size(max = 500) String question) {
}
