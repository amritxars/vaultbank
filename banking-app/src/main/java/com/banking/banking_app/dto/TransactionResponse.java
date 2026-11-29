package com.banking.banking_app.dto;

import com.banking.banking_app.entity.Transaction;
import com.banking.banking_app.entity.TransactionType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransactionResponse(
        Long id,
        TransactionType type,
        BigDecimal amount,
        BigDecimal balanceAfter,
        String counterpartyAccountNumber,
        String description,
        LocalDateTime timestamp
) {
    public static TransactionResponse from(Transaction tx) {
        return new TransactionResponse(
                tx.getId(),
                tx.getType(),
                tx.getAmount(),
                tx.getBalanceAfter(),
                tx.getCounterpartyAccountNumber(),
                tx.getDescription(),
                tx.getTimestamp()
        );
    }
}