package com.banking.banking_app.service;

import com.banking.banking_app.dto.AccountResponse;
import com.banking.banking_app.dto.CreateAccountRequest;
import com.banking.banking_app.dto.RecipientResponse;
import com.banking.banking_app.dto.TransactionResponse;
import com.banking.banking_app.dto.TransferRequest;
import com.banking.banking_app.dto.UpdateAccountRequest;
import com.banking.banking_app.entity.Account;
import com.banking.banking_app.entity.IdempotencyRecord;
import com.banking.banking_app.entity.Transaction;
import com.banking.banking_app.entity.TransactionType;
import com.banking.banking_app.entity.User;
import com.banking.banking_app.exception.AccountNotFoundException;
import com.banking.banking_app.exception.InvalidBankingOperationException;
import com.banking.banking_app.repository.AccountRepository;
import com.banking.banking_app.repository.IdempotencyRecordRepository;
import com.banking.banking_app.repository.TransactionRepository;
import com.banking.banking_app.repository.UserRepository;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final IdempotencyRecordRepository idempotencyRecordRepository;
    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;

    private final SecureRandom random = new SecureRandom();

    public AccountService(
            AccountRepository accountRepository,
            IdempotencyRecordRepository idempotencyRecordRepository,
            UserRepository userRepository,
            TransactionRepository transactionRepository) {

        this.accountRepository = accountRepository;
        this.idempotencyRecordRepository = idempotencyRecordRepository;
        this.userRepository = userRepository;
        this.transactionRepository = transactionRepository;
    }

    // Identify the currently authenticated user.
    private User getAuthenticatedUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            throw new IllegalStateException("User is not authenticated");
        }

        return userRepository.findByUsername(authentication.getName())
                .orElseThrow(() ->
                        new IllegalStateException("Authenticated user not found"));
    }

    // Generate a unique 10-digit account number.
    private String generateAccountNumber() {

        String accountNumber;

        do {
            StringBuilder number = new StringBuilder();

            number.append(1 + random.nextInt(9));

            for (int i = 1; i < 10; i++) {
                number.append(random.nextInt(10));
            }

            accountNumber = number.toString();

        } while (accountRepository.existsByAccountNumber(accountNumber));

        return accountNumber;
    }

    // Retrieve an account only if the authenticated user owns it.
    private Account getAccountOwnedByAuthenticatedUser(Long id) {

        if (id == null) {
            throw new AccountNotFoundException("Account not found");
        }

        User authenticatedUser = getAuthenticatedUser();

        Account account = accountRepository.findById(id)
                .orElseThrow(() ->
                        new AccountNotFoundException(
                                "Account not found with id: " + id));

        if (account.getOwner() == null
                || !account.getOwner().getId()
                .equals(authenticatedUser.getId())) {

            throw new AccountNotFoundException(
                    "Account not found with id: " + id);
        }

        return account;
    }

    // Validate deposit and withdrawal amounts.
    private void validatePositiveAmount(BigDecimal amount) {

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidBankingOperationException(
                    "Amount must be positive");
        }
    }

    // Create an account for the authenticated user.
    @Transactional
    public AccountResponse createAccount(CreateAccountRequest request) {

        if (request == null) {
            throw new InvalidBankingOperationException(
                    "Account request is required");
        }

        User authenticatedUser = getAuthenticatedUser();

        Account account = new Account();

        account.setAccountNumber(generateAccountNumber());
        account.setAccountHolderName(request.getAccountHolderName());
        account.setAccountType(request.getAccountType());
        account.setBalance(BigDecimal.ZERO);
        account.setOwner(authenticatedUser);

        Account savedAccount = accountRepository.save(account);

        return mapToResponse(savedAccount);
    }

    // Deposit into an account owned by the authenticated user.
    @Transactional
    public AccountResponse deposit(Long id, BigDecimal amount) {

        validatePositiveAmount(amount);

        Account account = getAccountOwnedByAuthenticatedUser(id);

        account.setBalance(account.getBalance().add(amount));

        Account savedAccount = accountRepository.save(account);

        transactionRepository.save(new Transaction(
                savedAccount,
                TransactionType.DEPOSIT,
                amount,
                savedAccount.getBalance(),
                null,
                "Cash/Online Deposit"
        ));

        return mapToResponse(savedAccount);
    }

    // Withdraw from an account owned by the authenticated user.
    @Transactional
    public AccountResponse withdraw(Long id, BigDecimal amount) {

        validatePositiveAmount(amount);

        Account account = getAccountOwnedByAuthenticatedUser(id);

        if (account.getBalance().compareTo(amount) < 0) {
            throw new InvalidBankingOperationException(
                    "Insufficient balance");
        }

        account.setBalance(account.getBalance().subtract(amount));

        Account savedAccount = accountRepository.save(account);

        transactionRepository.save(new Transaction(
                savedAccount,
                TransactionType.WITHDRAWAL,
                amount,
                savedAccount.getBalance(),
                null,
                "Withdrawal"
        ));

        return mapToResponse(savedAccount);
    }

    // Transfer money from the authenticated user's account
    // to a different account.
    @Transactional
    public void transfer(TransferRequest request) {

        if (request == null) {
            throw new InvalidBankingOperationException(
                    "Transfer request is required");
        }

        Long fromId = request.getFromAccountId();
        String toAccountNumber = request.getToAccountNumber();
        BigDecimal amount = request.getAmount();
        String idempotencyKey = request.getIdempotencyKey();

        if (fromId == null) {
            throw new InvalidBankingOperationException(
                    "Source account is required");
        }

        if (toAccountNumber == null
                || !toAccountNumber.matches("\\d{10}")) {
            throw new InvalidBankingOperationException(
                    "A valid 10-digit destination account number is required");
        }

        validatePositiveAmount(amount);

        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new InvalidBankingOperationException(
                    "Idempotency key is required");
        }

        // The source account MUST belong to the authenticated user.
        Account source = getAccountOwnedByAuthenticatedUser(fromId);

        // Resolve the destination using its account number.
        Account destination = accountRepository
                .findByAccountNumber(toAccountNumber)
                .orElseThrow(() ->
                        new AccountNotFoundException("Destination account not found"));

        // Prevent transferring to the same account.
        if (source.getId().equals(destination.getId())) {
            throw new InvalidBankingOperationException(
                    "Source and destination accounts must be different");
        }

        // Do not process the same transfer key twice.
        if (idempotencyRecordRepository
                .existsByIdempotencyKey(idempotencyKey)) {
            return;
        }

        // Ensure the source account has enough funds.
        if (source.getBalance().compareTo(amount) < 0) {
            throw new InvalidBankingOperationException(
                    "Insufficient balance");
        }

        // Update both account balances.
        source.setBalance(source.getBalance().subtract(amount));
        destination.setBalance(destination.getBalance().add(amount));

        accountRepository.save(source);
        accountRepository.save(destination);

        // Record both sides of the transfer.
        transactionRepository.save(new Transaction(
                source,
                TransactionType.TRANSFER_OUT,
                amount,
                source.getBalance(),
                destination.getAccountNumber(),
                "Transfer to " + destination.getAccountNumber()
        ));

        transactionRepository.save(new Transaction(
                destination,
                TransactionType.TRANSFER_IN,
                amount,
                destination.getBalance(),
                source.getAccountNumber(),
                "Transfer from " + source.getAccountNumber()
        ));

        // Record the idempotency key within the same transaction.
        idempotencyRecordRepository.save(
                new IdempotencyRecord(idempotencyKey));
    }

    // Retrieve transaction history for an account owned by the authenticated user.
    @Transactional(readOnly = true)
    public List<TransactionResponse> getAccountTransactions(Long id) {

        Account account = getAccountOwnedByAuthenticatedUser(id);

        return transactionRepository.findByAccountIdOrderByTimestampDesc(account.getId())
                .stream()
                .map(TransactionResponse::from)
                .collect(Collectors.toList());
    }

    // List only accounts belonging to the authenticated user.
    @Transactional(readOnly = true)
    public List<AccountResponse> getAllAccounts() {

        User authenticatedUser = getAuthenticatedUser();

        return accountRepository.findByOwnerId(authenticatedUser.getId())
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // Retrieve an account only if the user owns it.
    @Transactional(readOnly = true)
    public AccountResponse getAccountById(Long id) {

        Account account = getAccountOwnedByAuthenticatedUser(id);

        return mapToResponse(account);
    }

    @Transactional(readOnly = true)
    public RecipientResponse getAccountByNumber(String accountNumber) {

        if (accountNumber == null || !accountNumber.matches("\\d{10}")) {
            throw new AccountNotFoundException("Account not found");
        }

        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() ->
                        new AccountNotFoundException("Account not found"));

        String accountNumberValue = account.getAccountNumber();

        String maskedAccountNumber =
                "******" + accountNumberValue.substring(accountNumberValue.length() - 4);

        return new RecipientResponse(
                account.getAccountHolderName(),
                maskedAccountNumber,
                account.getAccountType()
        );
    }

    // Update only an account owned by the authenticated user.
    @Transactional
    public Optional<AccountResponse> updateAccount(
            Long id,
            UpdateAccountRequest updatedAccount) {

        if (updatedAccount == null) {
            throw new InvalidBankingOperationException(
                    "Account update request is required");
        }

        Account account = getAccountOwnedByAuthenticatedUser(id);

        account.setAccountHolderName(
                updatedAccount.getAccountHolderName());

        account.setAccountType(
                updatedAccount.getAccountType());

        Account savedAccount = accountRepository.save(account);

        return Optional.of(mapToResponse(savedAccount));
    }

    // Delete only an account owned by the authenticated user.
    @Transactional
    public boolean deleteAccount(Long id) {

        Account account = getAccountOwnedByAuthenticatedUser(id);

        accountRepository.delete(account);

        return true;
    }

    // Convert entity into response DTO.
    private AccountResponse mapToResponse(Account account) {

        return new AccountResponse(
                account.getId(),
                account.getAccountHolderName(),
                account.getAccountNumber(),
                account.getAccountType(),
                account.getBalance()
        );
    }
}