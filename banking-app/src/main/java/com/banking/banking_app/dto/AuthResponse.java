package com.banking.banking_app.dto;

public class AuthResponse {

    private String token;
    private String tokenType;
    private Long userId;
    private String username;
    private String email;

    public AuthResponse() {
    }

    public AuthResponse(
            String token,
            Long userId,
            String username,
            String email
    ) {
        this.token = token;
        this.tokenType = "Bearer";
        this.userId = userId;
        this.username = username;
        this.email = email;
    }

    public String getToken() {
        return token;
    }

    public String getTokenType() {
        return tokenType;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public String getEmail() {
        return email;
    }
}