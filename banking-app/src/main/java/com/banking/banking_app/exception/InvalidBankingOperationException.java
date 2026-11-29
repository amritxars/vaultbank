package com.banking.banking_app.exception;

public class InvalidBankingOperationException extends RuntimeException {

    public InvalidBankingOperationException(String message) {
        super(message);
    }
}