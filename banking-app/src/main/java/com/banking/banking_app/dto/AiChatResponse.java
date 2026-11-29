package com.banking.banking_app.dto;

import java.time.LocalDateTime;

public record AiChatResponse(
        String answer,
        LocalDateTime timestamp
) {}