package com.campusiq.ai;

import com.campusiq.student.StudentAcademicSummary;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class AiService {
    private static final Logger logger = LoggerFactory.getLogger(AiService.class);
    private static final String SYSTEM_PROMPT = """
            You are CampusIQ's academic assistant for one student. Answer using only the supplied question
            and academic summary. Do not infer missing data, compare the student to other people, or claim
            to change any academic records. If records are missing, say so. Give concise, supportive,
            practical study suggestions based only on the supplied data.
            """;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String apiUrl;
    private final String model;

    public AiService(
            RestTemplate restTemplate,
            ObjectMapper objectMapper,
            @Value("${openai.api.key:}") String apiKey,
            @Value("${openai.api.url:https://api.openai.com/v1/chat/completions}") String apiUrl,
            @Value("${openai.api.model:gpt-4o-mini}") String model) {
        this.restTemplate = restTemplate;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey;
        this.apiUrl = apiUrl;
        this.model = model;
    }

    public Optional<String> getAiResponse(String question, StudentAcademicSummary summary) {
        if (apiKey == null || apiKey.isBlank() || apiUrl == null || apiUrl.isBlank()) {
            return Optional.empty();
        }

        try {
            String userContent = "Question: " + question + "\n\nStudent academic data: "
                    + objectMapper.writeValueAsString(summary);
            Map<String, Object> requestBody = Map.of(
                    "model", model,
                    "messages", List.of(
                            Map.of("role", "system", "content", SYSTEM_PROMPT),
                            Map.of("role", "user", "content", userContent)),
                    "max_tokens", 350,
                    "temperature", 0.3);

            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(apiKey);
            headers.setContentType(MediaType.APPLICATION_JSON);
            JsonNode response = restTemplate.postForObject(
                    apiUrl, new HttpEntity<>(requestBody, headers), JsonNode.class);
            String answer = response == null
                    ? ""
                    : response.path("choices").path(0).path("message").path("content").asText("").trim();
            return answer.isEmpty() ? Optional.empty() : Optional.of(answer);
        } catch (RestClientException exception) {
            logger.warn("Academic assistant AI service unavailable ({})",
                    exception.getClass().getSimpleName());
            return Optional.empty();
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Could not prepare the academic summary for the AI service", exception);
        }
    }
}
