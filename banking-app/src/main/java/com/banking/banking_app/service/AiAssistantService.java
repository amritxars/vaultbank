package com.banking.banking_app.service;

import com.banking.banking_app.dto.AiChatResponse;
import com.banking.banking_app.entity.Account;
import com.banking.banking_app.entity.Transaction;
import com.banking.banking_app.entity.User;
import com.banking.banking_app.exception.AccountNotFoundException;
import com.banking.banking_app.exception.InvalidBankingOperationException;
import com.banking.banking_app.repository.AccountRepository;
import com.banking.banking_app.repository.TransactionRepository;
import com.banking.banking_app.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class AiAssistantService {

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;
    private final RestClient restClient;

    @Value("${gemini.api.key:}")
    private String apiKey;

    @Value("${gemini.api.model:gemini-2.5-flash}")
    private String model;

    public AiAssistantService(
            AccountRepository accountRepository,
            TransactionRepository transactionRepository,
            UserRepository userRepository) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
        this.restClient = RestClient.create();
    }

    private User getAuthenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new IllegalStateException("User is not authenticated");
        }
        return userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new IllegalStateException("Authenticated user not found"));
    }

    @Transactional(readOnly = true)
    public AiChatResponse askAssistant(String question, Long accountId) {
        String context = buildFinancialContext(accountId);
        String prompt = """
                You are VaultBank's read-only AI financial assistant.
                Rules:
                - Answer concisely and clearly using ONLY the user's account and transaction data below.
                - Never claim to execute deposits, withdrawals, or transfers; if asked, politely explain you are read-only and guide them to use the dashboard.
                - Format currency amounts cleanly.

                USER FINANCIAL DATA:
                %s

                USER QUESTION:
                %s
                """.formatted(context, question);

        String reply = callGemini(prompt);
        return new AiChatResponse(reply, LocalDateTime.now());
    }

    @Transactional(readOnly = true)
    public AiChatResponse getSpendingInsights() {
        return askAssistant(
                "Give me a brief 3-bullet summary of my current balances, recent spending/transfer activity, and one practical savings tip.",
                null
        );
    }

    private String buildFinancialContext(Long accountId) {
        User user = getAuthenticatedUser();
        List<Account> accounts;

        if (accountId != null) {
            Account account = accountRepository.findById(accountId)
                    .orElseThrow(() -> new AccountNotFoundException("Account not found with id: " + accountId));
            if (account.getOwner() == null || !account.getOwner().getId().equals(user.getId())) {
                throw new AccountNotFoundException("Account not found with id: " + accountId);
            }
            accounts = List.of(account);
        } else {
            accounts = accountRepository.findByOwnerId(user.getId());
        }

        if (accounts.isEmpty()) {
            return "The user currently has no bank accounts.";
        }

        StringBuilder sb = new StringBuilder();
        for (Account acc : accounts) {
            String accNum = acc.getAccountNumber();
            String masked = accNum != null && accNum.length() >= 4
                    ? "******" + accNum.substring(accNum.length() - 4)
                    : "****";

            sb.append(String.format(
                    "Account (%s | %s | Holder: %s): Balance = %s%n",
                    acc.getAccountType(), masked, acc.getAccountHolderName(), acc.getBalance()
            ));

            List<Transaction> transactions = transactionRepository
                    .findByAccountIdOrderByTimestampDesc(acc.getId())
                    .stream()
                    .limit(15)
                    .toList();

            if (transactions.isEmpty()) {
                sb.append("  Recent Transactions: None\n");
            } else {
                sb.append("  Recent Transactions (latest first):\n");
                for (Transaction tx : transactions) {
                    sb.append(String.format(
                            "    - [%s] %s: %s (Balance after: %s) - %s%n",
                            tx.getTimestamp().toLocalDate(),
                            tx.getType(),
                            tx.getAmount(),
                            tx.getBalanceAfter(),
                            tx.getDescription() != null ? tx.getDescription() : ""
                    ));
                }
            }
        }
        return sb.toString();
    }

    private record GeminiResponse(List<Candidate> candidates) {}
    private record Candidate(Content content) {}
    private record Content(List<Part> parts) {}
    private record Part(String text) {}

    private String callGemini(String prompt) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new InvalidBankingOperationException(
                    "GEMINI_API_KEY environment variable is not configured.");
        }

        String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                + model + ":generateContent?key=" + apiKey;

        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(Map.of("text", prompt)))
                )
        );

        try {
            GeminiResponse response = restClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(GeminiResponse.class);

            if (response != null
                    && response.candidates() != null
                    && !response.candidates().isEmpty()
                    && response.candidates().get(0).content() != null
                    && response.candidates().get(0).content().parts() != null
                    && !response.candidates().get(0).content().parts().isEmpty()) {
                return response.candidates().get(0).content().parts().get(0).text();
            }
            return "No response returned by the AI assistant.";
        } catch (Exception e) {
            throw new InvalidBankingOperationException(
                    "Failed to reach Gemini AI service: " + e.getMessage());
        }
    }
}