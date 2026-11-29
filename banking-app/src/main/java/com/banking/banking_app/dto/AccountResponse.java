package com.banking.banking_app.dto;
import java.math.BigDecimal;
public class AccountResponse {

    private Long id;
    private String accountHolderName;
    private String accountNumber;
    private String accountType;
    private BigDecimal balance;
    public AccountResponse() {
    }

    public AccountResponse(
            Long id,
            String accountHolderName,
            String accountNumber,
            String accountType,
            BigDecimal balance) {
        this.id = id;
        this.accountHolderName = accountHolderName;
        this.accountNumber = accountNumber;
        this.accountType = accountType;
        this.balance = balance;
    }

    public Long getId() {
        return id;
    }

    public String getAccountHolderName() {
        return accountHolderName;
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public String getAccountType() {
        return accountType;
    }

    public BigDecimal getBalance() {
        return balance;
    }
}