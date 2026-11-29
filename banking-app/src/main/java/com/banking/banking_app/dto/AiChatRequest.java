package com.banking.banking_app.dto;

import jakarta.validation.constraints.NotBlank;

public record AiChatRequest(
        @NotBlank(message = "Question cannot be empty")
        String question,
        Long accountId
) {}