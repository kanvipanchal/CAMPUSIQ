package com.campusiq.ai;

import com.campusiq.student.StudentAcademicSummary;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class AiServiceTest {
    private static final String API_URL = "https://ai.example.test/v1/chat/completions";

    @Test
    void returnsNoSuggestionWhenBackendKeyIsNotConfigured() {
        RestTemplate restTemplate = new RestTemplate();
        AiService service = new AiService(restTemplate, new ObjectMapper(), "", API_URL, "test-model");

        assertTrue(service.getAiResponse("How is my attendance?", emptySummary()).isEmpty());
    }

    @Test
    void sendsOnlyQuestionAndAcademicSummaryAndParsesAssistantReply() {
        RestTemplate restTemplate = new RestTemplate();
        ObjectMapper objectMapper = new ObjectMapper();
        MockRestServiceServer server = MockRestServiceServer.bindTo(restTemplate).build();
        server.expect(requestTo(API_URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header(HttpHeaders.AUTHORIZATION, "Bearer test-key"))
                .andExpect(content().string(org.hamcrest.Matchers.allOf(
                        org.hamcrest.Matchers.containsString("How is my attendance?"),
                        org.hamcrest.Matchers.containsString("Compilers"),
                        org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("studentId")),
                        org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("email")))))
                .andRespond(withSuccess(
                        "{\"choices\":[{\"message\":{\"content\":\"Your attendance is 80%.\"}}]}",
                        MediaType.APPLICATION_JSON));
        AiService service = new AiService(restTemplate, objectMapper, "test-key", API_URL, "test-model");

        var answer = service.getAiResponse("How is my attendance?", summaryWithSubject());

        assertEquals("Your attendance is 80%.", answer.orElseThrow());
        server.verify();
    }

    private static StudentAcademicSummary emptySummary() {
        return new StudentAcademicSummary(0, 0, 0, List.of(), 0, 0, List.of(), List.of());
    }

    private static StudentAcademicSummary summaryWithSubject() {
        return new StudentAcademicSummary(
                5,
                4,
                80,
                List.of(new StudentAcademicSummary.SubjectAttendance("Compilers", 5, 4, 80)),
                0,
                0,
                List.of(),
                List.of());
    }
}
