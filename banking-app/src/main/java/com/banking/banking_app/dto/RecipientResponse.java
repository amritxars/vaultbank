package com.banking.banking_app.dto;

public class RecipientResponse {

    private String accountHolderName;
    private String maskedAccountNumber;
    private String accountType;

    public RecipientResponse(
            String accountHolderName,
            String maskedAccountNumber,
            String accountType) {
        this.accountHolderName = accountHolderName;
        this.maskedAccountNumber = maskedAccountNumber;
        this.accountType = accountType;
    }

    public String getAccountHolderName() {
        return accountHolderName;
    }

    public String getMaskedAccountNumber() {
        return maskedAccountNumber;
    }

    public String getAccountType() {
        return accountType;
    }
}