package com.banking.banking_app.service;

import com.banking.banking_app.dto.AccountResponse;
import com.banking.banking_app.dto.TransferRequest;
import com.banking.banking_app.entity.Account;
import com.banking.banking_app.entity.IdempotencyRecord;
import com.banking.banking_app.entity.User;
import com.banking.banking_app.exception.AccountNotFoundException;
import com.banking.banking_app.exception.InvalidBankingOperationException;
import com.banking.banking_app.repository.AccountRepository;
import com.banking.banking_app.repository.IdempotencyRecordRepository;
import com.banking.banking_app.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AccountServiceTest {

    @Mock
    private AccountRepository accountRepository;

    @Mock
    private IdempotencyRecordRepository idempotencyRecordRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private AccountService accountService;

    private User authenticatedUser;

    private Account account;
    private Account destinationAccount;

    @BeforeEach
    void setUp() {
        authenticatedUser = new User();
        authenticatedUser.setUsername("testuser");

        when(userRepository.findByUsername("testuser"))
                .thenReturn(Optional.of(authenticatedUser));

        Authentication authentication = mock(Authentication.class);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getPrincipal()).thenReturn("testuser");
        when(authentication.getName()).thenReturn("testuser");

        SecurityContext securityContext = mock(SecurityContext.class);
        when(securityContext.getAuthentication()).thenReturn(authentication);
        SecurityContextHolder.setContext(securityContext);

        account = new Account();
        account.setId(1L);
        account.setAccountHolderName("Amrit");
        account.setAccountNumber("1234567890");
        account.setAccountType("SAVINGS");
        account.setBalance(new BigDecimal("5000.00"));
        account.setOwner(authenticatedUser);

        destinationAccount = new Account();
        destinationAccount.setId(2L);
        destinationAccount.setAccountHolderName("Test User");
        destinationAccount.setAccountNumber("9876543210");
        destinationAccount.setAccountType("CURRENT");
        destinationAccount.setBalance(new BigDecimal("2000.00"));
        destinationAccount.setOwner(authenticatedUser);
    }

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void depositShouldIncreaseBalance() {
        when(accountRepository.findById(1L))
                .thenReturn(Optional.of(account));
        when(accountRepository.save(account))
                .thenReturn(account);

        AccountResponse response = accountService.deposit(
                1L, new BigDecimal("1000.00"));

        assertEquals(
                0,
                new BigDecimal("6000.00").compareTo(response.getBalance())
        );

        verify(accountRepository).save(account);
    }

    @Test
    void withdrawShouldDecreaseBalance() {
        when(accountRepository.findById(1L))
                .thenReturn(Optional.of(account));
        when(accountRepository.save(account))
                .thenReturn(account);

        AccountResponse response = accountService.withdraw(
                1L, new BigDecimal("1000.00"));

        assertEquals(
                0,
                new BigDecimal("4000.00").compareTo(response.getBalance())
        );

        verify(accountRepository).save(account);
    }

    @Test
    void withdrawShouldFailWhenBalanceIsInsufficient() {
        when(accountRepository.findById(1L))
                .thenReturn(Optional.of(account));

        assertThrows(
                InvalidBankingOperationException.class,
                () -> accountService.withdraw(
                        1L, new BigDecimal("6000.00"))
        );

        verify(accountRepository, never()).save(any(Account.class));
    }

    @Test
    void getAccountByIdShouldFailWhenAccountDoesNotExist() {
        when(accountRepository.findById(99L))
                .thenReturn(Optional.empty());

        assertThrows(
                AccountNotFoundException.class,
                () -> accountService.getAccountById(99L)
        );
    }

    @Test
    void transferShouldMoveMoneyBetweenAccounts() {
        when(idempotencyRecordRepository.existsByIdempotencyKey(anyString()))
                .thenReturn(false);
        when(accountRepository.findById(1L))
                .thenReturn(Optional.of(account));
        when(accountRepository.findByAccountNumber("9876543210"))
                .thenReturn(Optional.of(destinationAccount));
        when(accountRepository.save(account)).thenReturn(account);
        when(accountRepository.save(destinationAccount))
                .thenReturn(destinationAccount);

        TransferRequest request = new TransferRequest();
        request.setFromAccountId(1L);
        request.setToAccountNumber("9876543210");
        request.setAmount(new BigDecimal("1000.00"));
        request.setIdempotencyKey("transfer-test-001");

        accountService.transfer(request);

        assertEquals(
                0,
                new BigDecimal("4000.00").compareTo(account.getBalance())
        );
        assertEquals(
                0,
                new BigDecimal("3000.00")
                        .compareTo(destinationAccount.getBalance())
        );

        verify(accountRepository).save(account);
        verify(accountRepository).save(destinationAccount);
        verify(idempotencyRecordRepository)
                .save(any(IdempotencyRecord.class));
    }

    @Test
    void transferShouldFailWhenSourceBalanceIsInsufficient() {
        when(idempotencyRecordRepository.existsByIdempotencyKey(anyString()))
                .thenReturn(false);
        when(accountRepository.findById(1L))
                .thenReturn(Optional.of(account));
        when(accountRepository.findByAccountNumber("9876543210"))
                .thenReturn(Optional.of(destinationAccount));

        TransferRequest request = new TransferRequest();
        request.setFromAccountId(1L);
        request.setToAccountNumber("9876543210");
        request.setAmount(new BigDecimal("6000.00"));
        request.setIdempotencyKey("transfer-test-002");

        assertThrows(
                InvalidBankingOperationException.class,
                () -> accountService.transfer(request)
        );

        verify(accountRepository, never()).save(any(Account.class));
        verify(idempotencyRecordRepository, never())
                .save(any(IdempotencyRecord.class));
    }

    @Test
    void transferToSameAccountShouldFail() {
        when(idempotencyRecordRepository.existsByIdempotencyKey(anyString()))
                .thenReturn(false);
        when(accountRepository.findById(1L))
                .thenReturn(Optional.of(account));
        when(accountRepository.findByAccountNumber("1234567890"))
                .thenReturn(Optional.of(account));

        TransferRequest request = new TransferRequest();
        request.setFromAccountId(1L);
        request.setToAccountNumber("1234567890");
        request.setAmount(new BigDecimal("100.00"));
        request.setIdempotencyKey("transfer-test-003");

        assertThrows(
                InvalidBankingOperationException.class,
                () -> accountService.transfer(request)
        );

        verify(accountRepository, never()).save(any(Account.class));
        verify(idempotencyRecordRepository, never())
                .save(any(IdempotencyRecord.class));
    }

    @Test
    void transferShouldPropagateFailureWhenDestinationSaveFails() {
        when(idempotencyRecordRepository.existsByIdempotencyKey(anyString()))
                .thenReturn(false);
        when(accountRepository.findById(1L))
                .thenReturn(Optional.of(account));
        when(accountRepository.findByAccountNumber("9876543210"))
                .thenReturn(Optional.of(destinationAccount));
        when(accountRepository.save(account)).thenReturn(account);
        when(accountRepository.save(destinationAccount))
                .thenThrow(new RuntimeException("Database failure"));

        TransferRequest request = new TransferRequest();
        request.setFromAccountId(1L);
        request.setToAccountNumber("9876543210");
        request.setAmount(new BigDecimal("1000.00"));
        request.setIdempotencyKey("transfer-test-004");

        assertThrows(
                RuntimeException.class,
                () -> accountService.transfer(request)
        );

        verify(accountRepository).save(account);
        verify(accountRepository).save(destinationAccount);
        verify(idempotencyRecordRepository, never())
                .save(any(IdempotencyRecord.class));
    }

    @Test
    void duplicateTransferRequestShouldNotTransferMoneyTwice() {
        String idempotencyKey = "duplicate-transfer-001";

        when(idempotencyRecordRepository
                .existsByIdempotencyKey(idempotencyKey))
                .thenReturn(false)
                .thenReturn(true);

        when(accountRepository.findById(1L))
                .thenReturn(Optional.of(account));

        when(accountRepository.findByAccountNumber("9876543210"))
                .thenReturn(Optional.of(destinationAccount));

        when(accountRepository.save(account)).thenReturn(account);
        when(accountRepository.save(destinationAccount))
                .thenReturn(destinationAccount);

        TransferRequest request = new TransferRequest();
        request.setFromAccountId(1L);
        request.setToAccountNumber("9876543210");
        request.setAmount(new BigDecimal("1000.00"));
        request.setIdempotencyKey(idempotencyKey);

        // First request: transfer should succeed
        accountService.transfer(request);

        // Second request: same key, so transfer should be skipped
        accountService.transfer(request);

        // Balances should reflect only one transfer
        assertEquals(
                0,
                new BigDecimal("4000.00").compareTo(account.getBalance())
        );

        assertEquals(
                0,
                new BigDecimal("3000.00")
                        .compareTo(destinationAccount.getBalance())
        );

        // Each account should be saved only once
        verify(accountRepository, times(1)).save(account);
        verify(accountRepository, times(1)).save(destinationAccount);

        // Idempotency record should be saved only once
        verify(idempotencyRecordRepository, times(1))
                .save(any(IdempotencyRecord.class));
    }
}
