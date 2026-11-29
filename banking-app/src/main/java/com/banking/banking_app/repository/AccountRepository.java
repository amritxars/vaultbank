package com.banking.banking_app.repository;

import com.banking.banking_app.entity.Account;
import org.springframework.data.jpa.repository.JpaRepository;
import com.banking.banking_app.entity.Account;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import com.banking.banking_app.entity.Account;
import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, Long> {
    boolean existsByAccountNumber(String accountNumber);

    List<Account> findByOwnerId(Long ownerId);
    Optional<Account> findByAccountNumber(String accountNumber);
}
