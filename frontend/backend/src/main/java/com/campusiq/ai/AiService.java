package com.campusiq.ai;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import java.util.HashMap;
import java.util.Map;

@Service
public class AiService {

    @Value("${openai.api.key:}")
    private String openaiApiKey;

    @Value("${openai.api.url:https://api.openai.com/v1/chat/completions}")
    private String openaiApiUrl;

    private final RestTemplate restTemplate;

    public AiService(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    public String getAiResponse(String prompt) {
        if (openaiApiKey == null || openaiApiKey.trim().isEmpty()) {
            return "AI feature is not configured. Please set the OPENAI_API_KEY environment variable.";
        }

        Map<String, Object> requestBody = new HashMap<>();
        requestBody.put("model", "gpt-3.5-turbo-instruct");
        requestBody.put("prompt", prompt);
        requestBody.put("max_tokens", 150);
        requestBody.put("temperature", 0.7);

        try {
            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.set("Authorization", "Bearer " + openaiApiKey);
            headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);

            org.springframework.http.HttpEntity<Map<String, Object>> entity = new org.springframework.http.HttpEntity<>(requestBody, headers);

            OpenAiResponse response = restTemplate.postForObject(
                    openaiApiUrl,
                    entity,
                    OpenAiResponse.class
            );

            return response != null && response.getChoices() != null && response.getChoices().length > 0
                    ? response.getChoices()[0].getText() : "AI service returned empty response";
        } catch (Exception e) {
            return "Error communicating with AI service: " + e.getMessage();
        }
    }
}

class OpenAiResponse {
    private OpenAiChoice[] choices;

    public OpenAiChoice[] getChoices() {
        return choices;
    }

    public void setChoices(OpenAiChoice[] choices) {
        this.choices = choices;
    }
}

class OpenAiChoice {
    private String text;

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }
}