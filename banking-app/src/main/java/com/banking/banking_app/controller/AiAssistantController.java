package com.banking.banking_app.controller;

import com.banking.banking_app.dto.AiChatRequest;
import com.banking.banking_app.dto.AiChatResponse;
import com.banking.banking_app.service.AiAssistantService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/ai")
public class AiAssistantController {

    private final AiAssistantService aiAssistantService;

    public AiAssistantController(AiAssistantService aiAssistantService) {
        this.aiAssistantService = aiAssistantService;
    }

    @PostMapping("/ask")
    public AiChatResponse ask(@Valid @RequestBody AiChatRequest request) {
        return aiAssistantService.askAssistant(request.question(), request.accountId());
    }

    @GetMapping("/insights")
    public AiChatResponse getInsights() {
        return aiAssistantService.getSpendingInsights();
    }
}